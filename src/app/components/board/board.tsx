"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import {
  AlertCircle,
  Check,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import {
  taskFormSchema,
  type CreateTaskInput,
  type Task,
  type TaskFormValues,
  type TaskPriority,
  type TaskStatus,
} from "@/schemas/task";
import { useKanbanStore, type ActionResult } from "@/store/useKanbanStore";
import { columns } from "../../lib/dummy-data";
import Button from "../../ui/button";
import Modal from "../../ui/modal";
import Column from "./coloum";
import {
  calculatePosition,
  isStrictlyIncreasing,
  POSITION_GAP,
} from "@/lib/positions";
import BoardSwitcher from "./board-switcher";
import TaskCard, { isTaskOverdue } from "./taskcard";

type FormSubmitState = "idle" | "loading" | "success" | "error";
type BoardFilter = "all" | TaskPriority | "overdue";

interface TaskFormProps {
  initial: Task | null;
  defaultStatus: TaskStatus;
  onSubmit: (data: CreateTaskInput) => Promise<ActionResult>;
  onCancel: () => void;
}

function toDateInputValue(isoString?: string | null): string {
  if (!isoString) return "";
  return isoString.slice(0, 10);
}

function TaskForm({
  initial,
  defaultStatus,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const [submitState, setSubmitState] = useState<FormSubmitState>("idle");
  const [serverError, setServerError] = useState<string | null>(null);

  const baselineValues: TaskFormValues = {
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    priority: initial?.priority ?? "medium",
    status: initial?.status ?? defaultStatus,
    dueDate: toDateInputValue(initial?.dueDate),
    assignee: initial?.assignee ?? "",
    isInnovation: initial?.isInnovation ?? false,
  };

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: baselineValues,
  });

  const handleReset = () => {
    reset({
      title: "",
      description: "",
      priority: "medium",
      status: defaultStatus,
      dueDate: "",
      assignee: "",
      isInnovation: false,
    });
    clearErrors();
    setServerError(null);
    setSubmitState("idle");
  };

  const clearFeedback = () => {
    if (submitState === "error") setSubmitState("idle");
    if (serverError) setServerError(null);
  };

  const onValidSubmit = async (values: TaskFormValues) => {
    setServerError(null);
    setSubmitState("loading");

    const result = await onSubmit({
      title: values.title,
      description: values.description || undefined,
      priority: values.priority,
      status: values.status,
      dueDate: values.dueDate || null,
      assignee: values.assignee.trim() ? values.assignee.trim() : null,
      isInnovation: values.isInnovation,
    });

    if (!result.ok) {
      setSubmitState("error");
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          const firstMsg = messages[0];
          if (
            firstMsg &&
            (field === "title" ||
              field === "description" ||
              field === "priority" ||
              field === "status" ||
              field === "dueDate" ||
              field === "assignee")
          ) {
            setError(field, { type: "server", message: firstMsg });
          }
        }
      }
      setServerError(result.error ?? "Gagal menyimpan task.");
      return;
    }

    setSubmitState("success");
  };

  const onInvalidSubmit = () => {
    setSubmitState("error");
  };

  const inputClass =
    "min-h-[44px] w-full rounded-lg border border-zinc-500 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-[#1d4ed8]";

  return (
    <form
      onSubmit={handleSubmit(onValidSubmit, onInvalidSubmit)}
      noValidate
      className="flex flex-col gap-3"
    >
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
          <span>{serverError}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="task-title"
          className="mb-1 block text-sm font-medium text-zinc-800"
        >
          Judul *
        </label>
        <input
          id="task-title"
          {...register("title", { onChange: clearFeedback })}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? "task-title-error" : undefined}
          className={inputClass}
          placeholder="Contoh: Rapikan validasi form"
          autoFocus
        />
        {errors.title?.message && (
          <p
            id="task-title-error"
            role="alert"
            className="mt-1 text-xs font-medium text-red-700"
          >
            {errors.title.message}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="task-description"
          className="mb-1 block text-sm font-medium text-zinc-800"
        >
          Deskripsi
        </label>
        <textarea
          id="task-description"
          {...register("description", { onChange: clearFeedback })}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={
            errors.description ? "task-description-error" : undefined
          }
          className="w-full rounded-lg border border-zinc-500 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1d4ed8]"
          rows={3}
        />
        {errors.description?.message && (
          <p
            id="task-description-error"
            role="alert"
            className="mt-1 text-xs font-medium text-red-700"
          >
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="task-priority"
            className="mb-1 block text-sm font-medium text-zinc-800"
          >
            Prioritas
          </label>
          <select
            id="task-priority"
            {...register("priority", { onChange: clearFeedback })}
            className={inputClass}
          >
            <option value="low">Rendah</option>
            <option value="medium">Sedang</option>
            <option value="high">Tinggi</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="task-status"
            className="mb-1 block text-sm font-medium text-zinc-800"
          >
            Lajur
          </label>
          <select
            id="task-status"
            {...register("status", { onChange: clearFeedback })}
            className={inputClass}
          >
            {columns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="task-due-date"
            className="mb-1 block text-sm font-medium text-zinc-800"
          >
            Tenggat
          </label>
          <input
            id="task-due-date"
            type="date"
            {...register("dueDate", { onChange: clearFeedback })}
            aria-invalid={Boolean(errors.dueDate)}
            className={inputClass}
          />
          {errors.dueDate?.message && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-700">
              {errors.dueDate.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="task-assignee"
          className="mb-1 block text-sm font-medium text-zinc-800"
        >
          Penanggung jawab
        </label>
        <input
          id="task-assignee"
          type="text"
          maxLength={60}
          {...register("assignee", { onChange: clearFeedback })}
          placeholder="Nama penanggung jawab (opsional)"
          aria-invalid={Boolean(errors.assignee)}
          className={inputClass}
        />
        {errors.assignee?.message && (
          <p role="alert" className="mt-1 text-xs font-medium text-red-700">
            {errors.assignee.message}
          </p>
        )}
      </div>

      {initial && (
        <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border border-zinc-300 bg-[#faf9f6] px-3 py-2 text-sm text-zinc-900">
          <input
            type="checkbox"
            {...register("isInnovation", { onChange: clearFeedback })}
            className="h-4 w-4 accent-[#c2410c]"
          />
          <span className="font-medium">
            Tandai sebagai kartu inovasi utama
          </span>
        </label>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={submitState === "loading"}
          onClick={handleReset}
          className="gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </Button>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={submitState === "loading"}
            onClick={onCancel}
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={submitState === "loading"}
            className={
              submitState === "success"
                ? "bg-[#15803d] hover:bg-[#166534]"
                : submitState === "error"
                  ? "bg-red-700 hover:bg-red-800"
                  : ""
            }
          >
            {submitState === "loading" ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Menyimpan...</span>
              </span>
            ) : submitState === "success" ? (
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Tersimpan</span>
              </span>
            ) : initial ? (
              "Simpan"
            ) : (
              "Tambah"
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}

const FILTER_OPTIONS: Array<{ id: BoardFilter; label: string }> = [
  { id: "all", label: "Semua" },
  { id: "high", label: "Tinggi" },
  { id: "medium", label: "Sedang" },
  { id: "low", label: "Rendah" },
  { id: "overdue", label: "Terlambat" },
];

export default function Board() {
  const shouldReduceMotion = useReducedMotion();
  const {
    tasks,
    isLoading,
    error,
    errorStatus,
    fetchBoards,
    fetchTasks,
    activeBoardId,
    addTask,
    updateTask,
    deleteTask,
    clearError,
  } = useKanbanStore();

  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<BoardFilter>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [targetStatus, setTargetStatus] = useState<TaskStatus>("todo");
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const collisionDetection: CollisionDetection = (args) => {
    const pointerHits = pointerWithin(args);
    if (pointerHits.length > 0) return pointerHits;
    return rectIntersection(args);
  };

  useEffect(() => {
    void fetchBoards();
  }, [fetchBoards]);

  const openAddModal = (status: TaskStatus) => {
    setEditingTask(null);
    setTargetStatus(status);
    setIsModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const closeModal = () => setIsModalOpen(false);

  const handleSubmit = async (data: CreateTaskInput): Promise<ActionResult> => {
    const result = editingTask
      ? await updateTask(editingTask.id, {
          title: data.title,
          description: data.description ?? "",
          priority: data.priority,
          status: data.status,
          dueDate: data.dueDate ?? null,
          assignee: data.assignee ?? null,
          isInnovation: data.isInnovation ?? false,
        })
      : await addTask(data);

    if (result.ok) {
      closeModal();
    }
    return result;
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Yakin ingin menghapus task ini?")) return;
    await deleteTask(id);
  };

  const handleDropTask = (
    taskId: string,
    status: TaskStatus,
    targetIndex: number,
  ) => {
    const column = tasks
      .filter((t) => t.status === status && t.id !== taskId)
      .sort((a, b) => a.position - b.position);
    const position = isStrictlyIncreasing(column)
      ? calculatePosition(column, targetIndex)
      : null;

    if (position !== null) {
      void updateTask(taskId, { status, position });
      return;
    }

    const orderedIds = column.map((t) => t.id);
    orderedIds.splice(targetIndex, 0, taskId);

    orderedIds.forEach((id, i) => {
      const newPos = (i + 1) * POSITION_GAP;
      if (id === taskId) {
        void updateTask(id, { status, position: newPos });
      } else if (column.find((t) => t.id === id)?.position !== newPos) {
        void updateTask(id, { position: newPos });
      }
    });
  };

  const handleMoveStatus = async (taskId: string, status: TaskStatus) => {
    await updateTask(taskId, { status });
  };

  const handleDndStart = (event: DragStartEvent) => {
    setActiveTaskId(String(event.active.id));
  };

  const handleDndCancel = () => {
    setActiveTaskId(null);
  };

  const handleDndEnd = (event: DragEndEvent) => {
    setActiveTaskId(null);
    const { active, over } = event;
    if (!over) return;

    const draggedId = String(active.id);
    const overId = String(over.id);
    if (draggedId === overId) return;

    const draggedTask = tasks.find((t) => t.id === draggedId);
    if (!draggedTask) return;

    const isColumnDrop = columns.some((c) => c.id === overId);
    let nextStatus: TaskStatus;
    let targetIndex: number;

    if (isColumnDrop) {
      nextStatus = overId as TaskStatus;
      const colTasks = visibleTasks
        .filter((t) => t.status === nextStatus && t.id !== draggedId)
        .sort((a, b) => a.position - b.position);
      targetIndex = colTasks.length;
    } else {
      const overTask = tasks.find((t) => t.id === overId);
      if (!overTask) return;
      nextStatus = overTask.status;

      const sortedWithDragged = visibleTasks
        .filter((t) => t.status === nextStatus)
        .sort((a, b) => a.position - b.position);
      const colTasks = sortedWithDragged.filter((t) => t.id !== draggedId);
      const overIdx = colTasks.findIndex((t) => t.id === overId);
      targetIndex = overIdx === -1 ? colTasks.length : overIdx;

      if (draggedTask.status === nextStatus) {
        const oldIdx = sortedWithDragged.findIndex((t) => t.id === draggedId);
        const rawOverIdx = sortedWithDragged.findIndex((t) => t.id === overId);
        if (oldIdx !== -1 && rawOverIdx !== -1 && oldIdx < rawOverIdx) {
          targetIndex = overIdx + 1;
        }
      }
    }

    handleDropTask(draggedId, nextStatus, targetIndex);
  };

  const activeDragTask = activeTaskId
    ? (tasks.find((t) => t.id === activeTaskId) ?? null)
    : null;

  const totalTasks = tasks.length;
  const backlogCount = tasks.filter((t) => t.status === "backlog").length;
  const todoCount = tasks.filter((t) => t.status === "todo").length;
  const inProgressCount = tasks.filter((t) => t.status === "in-progress").length;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const overdueCount = tasks.filter((t) => isTaskOverdue(t)).length;

  const donePct =
    totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0;
  const doneWidth = totalTasks > 0 ? (doneCount / totalTasks) * 100 : 0;
  const inProgressWidth =
    totalTasks > 0
      ? Math.min(100 - doneWidth, (inProgressCount / totalTasks) * 100)
      : 0;

  const normalizedQuery = query.trim().toLowerCase();
  const hasActiveFilter = normalizedQuery.length > 0 || activeFilter !== "all";

  const visibleTasks = tasks.filter((t) => {
    const matchesQuery =
      normalizedQuery.length === 0 ||
      t.title.toLowerCase().includes(normalizedQuery) ||
      (t.description ?? "").toLowerCase().includes(normalizedQuery);

    if (!matchesQuery) return false;
    if (activeFilter === "all") return true;
    if (activeFilter === "overdue") return isTaskOverdue(t);
    return t.priority === activeFilter;
  });

  const progressTransition = shouldReduceMotion
    ? { duration: 0.2, ease: "easeOut" as const }
    : { type: "spring" as const, stiffness: 260, damping: 28 };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      {/* Progress & Filter Workspace Header */}
      <motion.section
        initial={shouldReduceMotion ? false : { opacity: 0.92, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        aria-label="Ringkasan progres dan kontrol papan"
        className="mb-6 rounded-xl border border-[#d8d4ca] bg-white p-4 sm:p-5"
      >
        <div className="mb-4 border-b border-zinc-200 pb-4">
          <BoardSwitcher />
        </div>
        <div className="flex flex-col gap-4 border-b border-zinc-200 pb-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2.5">
                <h1 className="text-base font-bold text-zinc-900">
                  Progres papan
                </h1>
                <span className="text-xs font-medium text-zinc-600">
                  {totalTasks === 0
                    ? "Belum ada tugas"
                    : `${doneCount} dari ${totalTasks} selesai`}
                </span>
              </div>
              <span className="font-mono text-sm font-bold text-[#1d4ed8] tabular-nums">
                {donePct}%
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Persentase tugas selesai"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={donePct}
              className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-sm bg-[#e6e3db]"
            >
              <motion.div
                initial={false}
                animate={{ width: `${doneWidth}%` }}
                transition={progressTransition}
                className="h-full bg-[#1d4ed8]"
              />
              <motion.div
                initial={false}
                animate={{ width: `${inProgressWidth}%` }}
                transition={progressTransition}
                className="h-full bg-zinc-400"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-700">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-[#f3f2ee] px-2.5 py-1 font-medium">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-xs bg-zinc-500"
              />
              Backlog: <strong className="tabular-nums">{backlogCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-[#f3f2ee] px-2.5 py-1 font-medium">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-xs bg-[#111113]"
              />
              To Do: <strong className="tabular-nums">{todoCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-[#f3f2ee] px-2.5 py-1 font-medium">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-xs bg-[#1d4ed8]"
              />
              Doing: <strong className="tabular-nums">{inProgressCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-[#f3f2ee] px-2.5 py-1 font-medium">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-xs bg-[#15803d]"
              />
              Done: <strong className="tabular-nums">{doneCount}</strong>
            </span>
            {overdueCount > 0 && (
              <span className="inline-flex items-center rounded-md border border-red-300 bg-red-100 px-2.5 py-1 font-semibold text-red-800">
                {overdueCount} terlambat
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Cari tugas"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari judul atau deskripsi..."
                className="min-h-[44px] w-full rounded-lg border border-zinc-400 bg-white py-2 pr-10 pl-9 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-[#1d4ed8]"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Hapus pencarian"
                  className="absolute top-1/2 right-0.5 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <LayoutGroup id="board-filters">
              <div
                role="group"
                aria-label="Filter prioritas dan tenggat"
                className="flex flex-wrap items-center gap-1.5 sm:gap-1 sm:rounded-lg sm:border sm:border-zinc-300 sm:bg-[#f3f2ee] sm:p-1"
              >
                {FILTER_OPTIONS.map((option) => {
                  const active = activeFilter === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActiveFilter(option.id)}
                      className={`relative min-h-[40px] cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors sm:min-h-[36px] sm:border-0 ${
                        active
                          ? "border-[#111113] text-white"
                          : "border-zinc-300 bg-[#f3f2ee] text-zinc-700 hover:text-zinc-900 sm:bg-transparent"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="board-filter-pill"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-md bg-[#111113]"
                        />
                      )}
                      <span className="relative z-10">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveFilter("all");
                }}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border border-zinc-400 bg-white px-3 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-100"
              >
                Reset filter
              </button>
            )}
            <Button
              className="min-h-[44px] gap-1.5"
              onClick={() => openAddModal("todo")}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Task Baru</span>
            </Button>
          </div>
        </div>
      </motion.section>

      {error && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
            <span>{error}</span>
          </div>
          <div className="flex items-center gap-2">
            {errorStatus === 401 ? (
              <Link
                href="/login"
                className="inline-flex min-h-9 items-center rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
              >
                Masuk ulang
              </Link>
            ) : (
              <button
                type="button"
                onClick={() =>
                  void (activeBoardId ? fetchTasks() : fetchBoards())
                }
                className="inline-flex min-h-[36px] cursor-pointer items-center rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
              >
                Coba lagi
              </button>
            )}
            <button
              type="button"
              onClick={clearError}
              className="inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div
          aria-busy="true"
          aria-label="Memuat papan tugas"
          className="grid grid-flow-col auto-cols-[minmax(260px,1fr)] gap-4 overflow-x-auto pb-2 lg:grid-flow-row lg:grid-cols-4 lg:overflow-visible lg:pb-0"
        >
          {columns.map((column) => (
            <div
              key={column.id}
              className="flex min-h-[340px] animate-pulse flex-col rounded-xl border border-[#d8d4ca] bg-[#eae8e1] p-3.5"
            >
              <div className="mb-4 flex items-center justify-between border-b border-[#d8d4ca] pb-2.5">
                <div className="h-5 w-28 rounded bg-zinc-300" />
                <div className="h-8 w-20 rounded-lg bg-zinc-300" />
              </div>
              <div className="flex flex-col gap-2.5">
                <div className="h-24 rounded-lg border border-zinc-300 bg-white p-3" />
                <div className="h-24 rounded-lg border border-zinc-300 bg-white p-3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={handleDndStart}
          onDragEnd={handleDndEnd}
          onDragCancel={handleDndCancel}
        >
          <div className="grid grid-flow-col auto-cols-[minmax(260px,1fr)] gap-4 overflow-x-auto pb-2 lg:grid-flow-row lg:grid-cols-4 lg:overflow-visible lg:pb-0">
            {columns.map((column, index) => (
              <Column
                key={column.id}
                index={index}
                column={column}
                tasks={visibleTasks.filter((t) => t.status === column.id)}
                hasActiveFilter={hasActiveFilter}
                onAdd={openAddModal}
                onEdit={openEditModal}
                onDelete={handleDelete}
                onMoveStatus={handleMoveStatus}
              />
            ))}
          </div>
          <DragOverlay>
            {activeDragTask ? (
              <div className="rotate-[1deg] opacity-95 shadow-lg">
                <TaskCard
                  task={activeDragTask}
                  onEdit={openEditModal}
                  onDelete={handleDelete}
                  onMoveStatus={handleMoveStatus}
                  isOverlay
                />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingTask ? "Edit Task" : "Tambah Task"}
      >
        <TaskForm
          key={editingTask?.id ?? `new-${targetStatus}-${isModalOpen}`}
          initial={editingTask}
          defaultStatus={targetStatus}
          onSubmit={handleSubmit}
          onCancel={closeModal}
        />
      </Modal>
    </div>
  );
}
