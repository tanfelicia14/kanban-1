"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import {
  AlertCircle,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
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
import { aiSparkleLottie, successCheckLottie } from "../../lib/lottie-animations";
import Button from "../../ui/button";
import LottieIcon from "../../ui/lottie-icon";
import Modal from "../../ui/modal";
import AiBreakdownModal from "./ai-breakdown-modal";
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
    <motion.form
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      onSubmit={handleSubmit(onValidSubmit, onInvalidSubmit)}
      noValidate
      className="flex flex-col gap-3"
    >
      <AnimatePresence>
        {serverError && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            <span>{serverError}</span>
          </motion.div>
        )}
      </AnimatePresence>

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
                <LottieIcon
                  animationData={successCheckLottie}
                  loop={false}
                  className="h-4 w-4"
                />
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
    </motion.form>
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
    isBoardsLoading,
    isLoading,
    error,
    errorStatus,
    fetchBoards,
    fetchTasks,
    activeBoardId,
    addTask,
    updateTask,
    deleteTask,
    moveTasks,
    clearError,
  } = useKanbanStore();

  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<BoardFilter>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [targetStatus, setTargetStatus] = useState<TaskStatus>("todo");
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [activeMobileLane, setActiveMobileLane] =
    useState<TaskStatus>("backlog");
  const mobileBoardRef = useRef<HTMLDivElement>(null);
  const laneLockUntil = useRef(0);

  const normalizedQuery = query.trim().toLowerCase();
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

  const byPosition = (a: Task, b: Task) => a.position - b.position;

  const handleDropTask = (
    taskId: string,
    status: TaskStatus,
    visibleIndex: number,
  ) => {
    const dragged = tasks.find((t) => t.id === taskId);
    if (!dragged) return;

      const column = tasks
      .filter((t) => t.status === status && t.id !== taskId)
      .sort(byPosition);

    // targetIndex dihitung terhadap kartu yang tampil (pencarian + filter),
    // jadi petakan ke index di daftar penuh lewat id yang sama dengan visibleTasks.
    const visibleIds = new Set(visibleTasks.map((t) => t.id));
    const visible = column.filter((t) => visibleIds.has(t.id));
    const anchor = visible[visibleIndex];
    const targetIndex = anchor
      ? column.findIndex((t) => t.id === anchor.id)
      : column.length;

    // Dijatuhkan di tempat yang sama: tidak perlu request
    if (dragged.status === status) {
      const currentIndex = tasks
        .filter((t) => t.status === status)
        .sort(byPosition)
        .findIndex((t) => t.id === taskId);
      if (currentIndex === targetIndex) return;
    }

    const position = isStrictlyIncreasing(column)
      ? calculatePosition(column, targetIndex)
      : null;

    if (position !== null) {
      void moveTasks([{ id: taskId, status, position }]);
      return;
    }

    // Celah habis: nomori ulang kolom, kirim hanya yang berubah
    const oldPos = new Map(column.map((t) => [t.id, t.position]));
    const orderedIds = column.map((t) => t.id);
    orderedIds.splice(targetIndex, 0, taskId);

    const moves = orderedIds
      .map((id, i) => ({
        id,
        position: (i + 1) * POSITION_GAP,
        status: id === taskId ? status : undefined,
      }))
      .filter((m) => m.id === taskId || oldPos.get(m.id) !== m.position);

    void moveTasks(moves);
  };

  const handleMoveStatus = async (taskId: string, status: TaskStatus) => {
    handleDropTask(taskId, status, Number.POSITIVE_INFINITY);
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

  const jumpToMobileLane = (status: TaskStatus, title: string) => {
    setActiveMobileLane(status);
    const container = mobileBoardRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(
      `[aria-label="Lajur ${title}"]`,
    );
    if (!target) return; {
    laneLockUntil.current = Date.now() + 700;
    const left =
      container.scrollLeft +
      target.getBoundingClientRect().left -
      container.getBoundingClientRect().left;
    container.scrollTo({
      left,
      behavior: shouldReduceMotion ? "auto" : "smooth",
    });
  };

 const handleMobileBoardScroll = () => {
    if (activeTaskId !== null) return; 
    if (Date.now() < laneLockUntil.current) return; 
    const container = mobileBoardRef.current;
    if (!container) return;
    const containerLeft = container.getBoundingClientRect().left;
    let closestStatus: TaskStatus = "backlog";
    let minDistance = Number.POSITIVE_INFINITY;

    for (const column of columns) {
      const el = container.querySelector<HTMLElement>(
        `[aria-label="Lajur ${column.title}"]`,
      );
      if (!el) continue;
      const dist = Math.abs(el.getBoundingClientRect().left - containerLeft);
      if (dist < minDistance) {
        minDistance = dist;
        closestStatus = column.id;
      }
    }
    setActiveMobileLane(closestStatus);
  };

  const totalTasks = tasks.length;
  const backlogCount = tasks.filter((t) => t.status === "backlog").length;
  const todoCount = tasks.filter((t) => t.status === "todo").length;
  const inProgressCount = tasks.filter((t) => t.status === "in-progress").length;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const overdueCount = tasks.filter((t) => isTaskOverdue(t)).length;
  const innovationCount = tasks.filter((t) => t.isInnovation).length;

  const donePct =
    totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0;
  const doneWidth = totalTasks > 0 ? (doneCount / totalTasks) * 100 : 0;
  const inProgressWidth =
    totalTasks > 0
      ? Math.min(100 - doneWidth, (inProgressCount / totalTasks) * 100)
      : 0;

  const hasActiveFilter = normalizedQuery.length > 0 || activeFilter !== "all";

  const progressTransition = shouldReduceMotion
    ? { duration: 0.2, ease: "easeOut" as const }
    : { type: "spring" as const, stiffness: 260, damping: 28 };

  const showSkeleton =
    !error && (isBoardsLoading || isLoading || activeBoardId === null);

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
      {error && (
        <div
          role="alert"
          className="sticky top-2 z-40 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 shadow-md"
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

      <AnimatePresence mode="wait" initial={false}>
        {showSkeleton ? (
          <motion.div
            key="board-skeleton"
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.16, ease: "easeOut" } }}
            aria-busy="true"
            aria-label="Memuat papan tugas"
          >
            <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12">
              <div className="flex animate-pulse flex-col justify-between gap-3 rounded-2xl border border-[#d8d4ca] bg-white p-4 lg:col-span-5">
                <div className="space-y-2">
                  <div className="h-3 w-20 rounded bg-zinc-200" />
                  <div className="h-10 w-full rounded-xl bg-zinc-200" />
                </div>
                <div className="flex gap-2">
                  <div className="h-10 flex-1 rounded-xl bg-zinc-200" />
                  <div className="h-10 w-20 rounded-xl bg-zinc-200" />
                </div>
              </div>

              <div className="flex animate-pulse flex-col justify-between gap-3 rounded-2xl border border-[#d8d4ca] bg-white p-4 lg:col-span-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="h-3 w-24 rounded bg-zinc-200" />
                    <div className="h-4 w-32 rounded bg-zinc-200" />
                  </div>
                  <div className="h-7 w-12 rounded bg-zinc-200" />
                </div>
                <div className="h-2.5 w-full rounded-full bg-zinc-200" />
                <div className="grid grid-cols-4 gap-1.5">
                  <div className="h-10 rounded-lg bg-zinc-200" />
                  <div className="h-10 rounded-lg bg-zinc-200" />
                  <div className="h-10 rounded-lg bg-zinc-200" />
                  <div className="h-10 rounded-lg bg-zinc-200" />
                </div>
              </div>

              <div className="flex animate-pulse flex-col justify-between gap-3 rounded-2xl border border-[#d8d4ca] bg-white p-4 md:col-span-2 lg:col-span-3">
                <div className="space-y-2">
                  <div className="h-3 w-16 rounded bg-zinc-200" />
                  <div className="flex gap-1.5">
                    <div className="h-6 w-28 rounded-md bg-zinc-200" />
                    <div className="h-6 w-24 rounded-md bg-zinc-200" />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="h-11 w-full rounded-xl bg-zinc-300" />
                  <div className="mx-auto h-3 w-40 rounded bg-zinc-200" />
                </div>
              </div>

              <div className="flex animate-pulse flex-col gap-3 rounded-2xl border border-[#d8d4ca] bg-white p-3.5 md:col-span-2 lg:col-span-12 lg:flex-row lg:items-center">
                <div className="h-10 w-full rounded-xl bg-zinc-200 sm:max-w-xs" />
                <div className="h-9 w-72 rounded-xl bg-zinc-200" />
              </div>
            </div>

            <div className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0 xl:grid-cols-4">
              {columns.map((column) => (
                <div
                  key={column.id}
                  className="flex h-[440px] w-[84vw] max-w-[330px] shrink-0 snap-start animate-pulse flex-col rounded-2xl border border-[#d8d4ca] bg-[#eae8e1] p-3.5 sm:h-[480px] sm:w-auto sm:max-w-none xl:h-[520px]"
                >
                  <div className="mb-4 flex items-center justify-between border-b border-[#d8d4ca] pb-2.5">
                    <div className="h-5 w-28 rounded bg-zinc-300" />
                    <div className="h-8 w-20 rounded-lg bg-zinc-300" />
                  </div>
                  <div className="flex flex-col gap-2.5">
                    <div className="h-28 rounded-xl border border-zinc-300 bg-white p-3" />
                    <div className="h-28 rounded-xl border border-zinc-300 bg-white p-3" />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="board-content"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Bento Box Workspace Header */}
            <section
              aria-label="Ringkasan progres dan kontrol papan"
              className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12"
            >
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.03 }}
          className="rounded-2xl border border-[#d8d4ca] bg-white p-4 lg:col-span-5"
        >
          <BoardSwitcher />
        </motion.div>

        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.08 }}
          className="flex flex-col justify-between gap-3 rounded-2xl border border-[#d8d4ca] bg-white p-4 lg:col-span-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                Progres papan
              </span>
              <p className="mt-0.5 text-sm font-semibold text-zinc-900">
                {totalTasks === 0
                  ? "Belum ada tugas"
                  : `${doneCount} dari ${totalTasks} selesai`}
              </p>
            </div>
            <span className="font-mono text-2xl leading-none font-bold text-[#1d4ed8] tabular-nums">
              {donePct}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Persentase tugas selesai"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={donePct}
            className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#e6e3db]"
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

          <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] text-zinc-700">
            <div className="rounded-lg border border-zinc-200 bg-[#f3f2ee] px-1.5 py-1">
              <span className="block text-[10px] text-zinc-500">Backlog</span>
              <strong className="font-mono text-xs text-zinc-900 tabular-nums">
                {backlogCount}
              </strong>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-[#f3f2ee] px-1.5 py-1">
              <span className="block text-[10px] text-zinc-500">To Do</span>
              <strong className="font-mono text-xs text-zinc-900 tabular-nums">
                {todoCount}
              </strong>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-[#f3f2ee] px-1.5 py-1">
              <span className="block text-[10px] text-zinc-500">Doing</span>
              <strong className="font-mono text-xs text-[#1d4ed8] tabular-nums">
                {inProgressCount}
              </strong>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-[#f3f2ee] px-1.5 py-1">
              <span className="block text-[10px] text-zinc-500">Done</span>
              <strong className="font-mono text-xs text-[#15803d] tabular-nums">
                {doneCount}
              </strong>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.13 }}
          className="flex flex-col justify-between gap-3 rounded-2xl border border-[#d8d4ca] bg-white p-4 md:col-span-2 lg:col-span-3"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                Sorotan
              </span>
              <LottieIcon animationData={aiSparkleLottie} className="h-5 w-5" />
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <span className="inline-flex items-center rounded-md border border-orange-200 bg-orange-50 px-2 py-0.5 text-xs font-semibold text-[#c2410c]">
                {innovationCount} inovasi utama
              </span>
              {overdueCount > 0 ? (
                <span className="inline-flex items-center rounded-md border border-red-300 bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                  {overdueCount} terlambat
                </span>
              ) : (
                <span className="inline-flex items-center rounded-md border border-zinc-200 bg-[#f3f2ee] px-2 py-0.5 text-xs font-medium text-zinc-700">
                  Tenggat aman
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Button
              type="button"
              className="min-h-[44px] w-full justify-center gap-1.5 rounded-xl"
              onClick={() => setIsAiModalOpen(true)}
            >
              <Sparkles
                className="h-4 w-4 text-[#fb923c]"
                aria-hidden="true"
              />
              <span>Pecah dengan AI</span>
            </Button>
            <p className="text-center text-[11px] text-zinc-500">
              Tambah manual tersedia di tiap kolom.
            </p>
          </div>
        </motion.div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[#d8d4ca] bg-white p-3.5 md:col-span-2 lg:col-span-12 lg:flex-row lg:items-center lg:justify-between">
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
                className="min-h-[42px] w-full rounded-xl border border-zinc-300 bg-[#faf9f6] py-2 pr-10 pl-9 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Hapus pencarian"
                  className="absolute top-1/2 right-0.5 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <LayoutGroup id="board-filters">
              <div
                role="group"
                aria-label="Filter prioritas dan tenggat"
                className="flex flex-wrap items-center gap-1.5 sm:gap-1 sm:rounded-xl sm:border sm:border-zinc-300 sm:bg-[#f3f2ee] sm:p-1"
              >
                {FILTER_OPTIONS.map((option) => {
                  const active = activeFilter === option.id;
                  return (
                    <motion.button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setActiveFilter(option.id)}
                      className={`relative min-h-[38px] cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors sm:min-h-[34px] sm:border-0 ${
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
                          className="absolute inset-0 rounded-lg bg-[#111113]"
                        />
                      )}
                      <span className="relative z-10">{option.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </LayoutGroup>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveFilter("all");
              }}
              className="inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-xl border border-zinc-300 bg-[#faf9f6] px-3 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-100"
            >
              Reset filter
            </button>
          )}
        </div>
            </section>

            <LayoutGroup id="mobile-lane-tabs">
              <div
                role="navigation"
                aria-label="Lompat ke kolom"
                className="mb-3 grid grid-cols-4 gap-1.5 sm:hidden"
              >
                {columns.map((column) => {
                  const count = visibleTasks.filter(
                    (t) => t.status === column.id,
                  ).length;
                  const isActive = activeMobileLane === column.id;
                  return (
                    <motion.button
                      key={column.id}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => jumpToMobileLane(column.id, column.title)}
                      className={`relative min-h-[40px] cursor-pointer rounded-xl border px-1.5 py-1 text-center text-[11px] font-semibold transition-colors ${
                        isActive
                          ? "border-[#111113] text-white"
                          : "border-[#d8d4ca] bg-white text-zinc-700"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="mobile-lane-pill"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-[11px] bg-[#111113]"
                        />
                      )}
                      <span className="relative z-10 block truncate">
                        {column.title}
                      </span>
                      <span
                        className={`relative z-10 font-mono text-[10px] tabular-nums ${
                          isActive ? "text-zinc-300" : "text-zinc-500"
                        }`}
                      >
                        {count}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </LayoutGroup>

            <DndContext
              sensors={sensors}
              collisionDetection={collisionDetection}
              onDragStart={handleDndStart}
              onDragEnd={handleDndEnd}
              onDragCancel={handleDndCancel}
            >
              <div
                ref={mobileBoardRef}
                onScroll={handleMobileBoardScroll}
                className={`flex gap-3.5 overflow-x-auto overscroll-x-contain pb-2 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0 xl:grid-cols-4 ${
                  activeTaskId !== null ? "snap-none" : "snap-x snap-mandatory"
                }`}
              >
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
                <DragOverlay dropAnimation={null}>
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
          </motion.div>
        )}
      </AnimatePresence>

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

      <AiBreakdownModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
      />
    </div>
  );
  }}