"use client";

import type { Task, TaskPriority } from "@/types/task";
import Button from "../../ui/button";

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

const priorityBadge: Record<TaskPriority, string> = {
  low: "bg-emerald-100 text-emerald-900",
  medium: "bg-amber-100 text-amber-900",
  high: "bg-red-100 text-red-900",
};

// Garis warna di sisi kiri kartu (menandai prioritas tugas)
const priorityBorder: Record<TaskPriority, string> = {
  low: "border-l-emerald-500",
  medium: "border-l-amber-500",
  high: "border-l-red-600",
};

export default function TaskCard({ task, onEdit, onDelete }: TaskCardProps) {
  return (
    <div
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", task.id)}
      className={`cursor-grab rounded-lg border-l-4 bg-white p-3 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md active:cursor-grabbing ${priorityBorder[task.priority]}`}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <h3 className="font-semibold text-slate-800">{task.title}</h3>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${priorityBadge[task.priority]}`}
        >
          {task.priority}
        </span>
      </div>

      {task.description && (
        <p className="mb-3 text-sm text-slate-600">{task.description}</p>
      )}

      {task.dueDate && (
        <p className="mb-3 font-mono text-xs text-zinc-600">
          Tenggat:{" "}
          {new Intl.DateTimeFormat("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }).format(new Date(task.dueDate))}
        </p>
      )}

      <div className="flex gap-2">
        <Button
          variant="secondary"
          className="bg-slate-100! hover:bg-slate-200!"
          onClick={() => onEdit(task)}
        >
          Edit
        </Button>
        <Button variant="danger" onClick={() => onDelete(task.id)}>
          Hapus
        </Button>
      </div>
    </div>
  );
}