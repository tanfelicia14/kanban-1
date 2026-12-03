"use client";

import { FormEvent, useEffect, useState } from "react";
import { useKanbanStore } from "@/store/useKanbanStore";
import type {
  CreateTaskInput,
  Task,
  TaskPriority,
  TaskStatus,
} from "@/types/task";
import { columns } from "../../lib/dummy-data";
import Button from "../../ui/button";
import Modal from "../../ui/modal";
import Column from "./coloum";

/* ---------- Form kecil untuk tambah/edit task ---------- */
interface TaskFormProps {
  initial: Task | null;
  defaultStatus: TaskStatus;
  onSubmit: (data: CreateTaskInput) => Promise<void> | void;
  onCancel: () => void;
}

function TaskForm({
  initial,
  defaultStatus,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [priority, setPriority] = useState<TaskPriority>(
    initial?.priority ?? "medium"
  );
  const [status, setStatus] = useState<TaskStatus>(
    initial?.status ?? defaultStatus
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const trimmedDescription = description.trim();
    onSubmit({
      title: title.trim(),
      ...(trimmedDescription ? { description: trimmedDescription } : {}),
      priority,
      status,
    });
  };

  const inputClass =
    "min-h-[44px] w-full rounded-lg border border-zinc-400 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#c2410c]";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div>
        <label
          htmlFor="task-title"
          className="mb-1 block text-sm font-medium text-zinc-800"
        >
          Judul *
        </label>
        <input
          id="task-title"
          className={inputClass}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Contoh: Buat halaman login"
          autoFocus
        />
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
          className="w-full rounded-lg border border-zinc-400 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#c2410c]"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="task-priority"
            className="mb-1 block text-sm font-medium text-zinc-800"
          >
            Prioritas
          </label>
          <select
            id="task-priority"
            className={inputClass}
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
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
            className={inputClass}
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
          >
            {columns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-2 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Batal
        </Button>
        <Button type="submit">{initial ? "Simpan" : "Tambah"}</Button>
      </div>
    </form>
  );
}

/* ---------- Board utama ---------- */
export default function Board() {
  const { tasks, isLoading, error, fetchTasks, addTask, updateTask, deleteTask } =
    useKanbanStore();

  const [query, setQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [targetStatus, setTargetStatus] = useState<TaskStatus>("todo");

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

  const handleSubmit = async (data: CreateTaskInput) => {
    const success = editingTask
      ? await updateTask(editingTask.id, {
          title: data.title,
          description: data.description ?? "",
          priority: data.priority,
          status: data.status,
        })
      : await addTask(data);

    if (success) {
      closeModal();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Yakin ingin menghapus task ini?")) return;
    await deleteTask(id);
  };

  const handleDropTask = async (taskId: string, status: TaskStatus) => {
    await updateTask(taskId, { status });
  };

  // Filter pencarian (berdasarkan judul)
  const visibleTasks = tasks.filter((t) =>
    t.title.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <div className="mb-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
        <input
          type="text"
          aria-label="Cari task"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari task..."
          className="min-h-[44px] w-full rounded-lg border border-zinc-400 bg-white px-3.5 py-2 text-sm text-zinc-900 shadow-xs focus:border-[#c2410c] sm:max-w-md"
        />
        <Button className="min-h-[44px]" onClick={() => openAddModal("todo")}>
          + Task Baru
        </Button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {isLoading ? (
        <p className="py-12 text-center text-sm text-slate-500">
          Memuat task...
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {columns.map((column) => (
            <Column
              key={column.id}
              column={column}
              tasks={visibleTasks.filter((t) => t.status === column.id)}
              onAdd={openAddModal}
              onEdit={openEditModal}
              onDelete={handleDelete}
              onDropTask={handleDropTask}
            />
          ))}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingTask ? "Edit Task" : "Tambah Task"}
      >
        {/* key memaksa form di-reset tiap kali modal dibuka untuk task berbeda */}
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
