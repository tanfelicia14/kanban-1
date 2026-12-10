"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { AlertCircle, Check, Loader2, RotateCcw } from "lucide-react";
import {
  taskFormSchema,
  type CreateTaskInput,
  type Task,
  type TaskFormValues,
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

type FormSubmitState = "idle" | "loading" | "success" | "error";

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
              field === "dueDate")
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
    "min-h-[44px] w-full rounded-lg border border-zinc-400 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#c2410c]";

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
          placeholder="Contoh: Buat halaman login"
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
          className="w-full rounded-lg border border-zinc-400 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#c2410c]"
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
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="task-status"
            className="mb-1 block text-sm font-medium text-zinc-800"
          >
            Kolom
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
                ? "bg-emerald-700 hover:bg-emerald-800"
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

export default function Board() {
  const {
    tasks,
    isLoading,
    error,
    errorStatus,
    fetchTasks,
    addTask,
    updateTask,
    deleteTask,
    moveTask,
    clearError,
  } = useKanbanStore();

  const [query, setQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [targetStatus, setTargetStatus] = useState<TaskStatus>("todo");

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => task.status === "done").length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  useEffect(() => {
    void fetchTasks();
  }, [fetchTasks]);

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

    const needle = query.toLowerCase();
    const column = tasks
      .filter((t) => t.status === status && t.id !== taskId)
      .sort(byPosition);

    const visible = column.filter((t) => t.title.toLowerCase().includes(needle));
    const anchor = visible[visibleIndex];
    const targetIndex = anchor
      ? column.findIndex((t) => t.id === anchor.id)
      : column.length;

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
      void moveTask({ id: taskId, status, position });
      return;
    }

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

    moves.forEach((move) => {
      void moveTask(move);
    });
  };

  const visibleTasks = tasks.filter((t) =>
    t.title.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
    <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
  <div className="mb-2 flex items-center justify-between text-sm">
    <span className="font-semibold text-slate-700">Ringkasan Progress</span>
    <span className="font-mono text-xs text-slate-600">
      {completedTasks} / {totalTasks} selesai ({progressPercent}%)
    </span>
  </div>
  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
    <div
      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
      style={{ width: `${progressPercent}%` }}
    />
  </div>
</div>
      <div className="mb-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
        <input
          type="text"
          aria-label="Cari task"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari task..."
          className="min-h-11 w-full rounded-lg border border-zinc-400 bg-white px-3.5 py-2 text-sm text-zinc-900 shadow-xs focus:border-[#c2410c] sm:max-w-md"
        />
        <Button className="min-h-11" onClick={() => openAddModal("todo")}>
          + Task Baru
        </Button>
      </div>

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
                onClick={() => void fetchTasks()}
                className="inline-flex min-h-9 items-center rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
              >
                Coba lagi
              </button>
            )}
            <button
              type="button"
              onClick={clearError}
              className="inline-flex min-h-9 items-center rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100"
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
          className="grid grid-cols-1 gap-4 md:grid-cols-3"
        >
          {columns.map((column) => (
            <div
              key={column.id}
              className="flex min-h-75 animate-pulse flex-col rounded-xl border-t-4 border-zinc-300 bg-white/80 p-3 shadow-sm"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="h-5 w-28 rounded bg-zinc-200" />
                <div className="h-8 w-20 rounded-lg bg-zinc-200" />
              </div>
              <div className="flex flex-col gap-3">
                <div className="h-24 rounded-lg border border-zinc-200 bg-zinc-100 p-3" />
                <div className="h-24 rounded-lg border border-zinc-200 bg-zinc-100 p-3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {columns.map((column) => (
            <Column
              key={column.id}
              column={column}
              tasks={visibleTasks.filter((t) => t.status === column.id)}
              onAdd={openAddModal}
              onEdit={(task) => openEditModal(task as Task)}
              onDelete={handleDelete}
              onDropTask={handleDropTask}
              onMove={(taskId, status) => {
                const task = tasks.find((item) => item.id === taskId);
                if (task) {
                  void moveTask({ id: taskId, status, position: task.position });
                }
              }}
            />
          ))}
        </div>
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
