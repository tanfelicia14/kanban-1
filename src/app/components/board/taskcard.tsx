"use client";

import { useSyncExternalStore } from "react";
import type { Task, TaskStatus } from "@/types/task";
import Button from "../../ui/button";
import { columns } from "../../lib/dummy-data";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";

// true = mouse/trackpad (drag native aman), false = layar sentuh
function useFinePointer(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(FINE_POINTER);
      mq.addEventListener("change", notify);
      return () => mq.removeEventListener("change", notify);
    },
    () => window.matchMedia(FINE_POINTER).matches,
    () => true,
  );
}

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, status: TaskStatus) => void;
}

const priorityBadge: Record<string, string> = {
  low: "bg-emerald-100 text-emerald-900",
  medium: "bg-amber-100 text-amber-900",
  high: "bg-red-100 text-red-900",
};

// Garis warna di sisi kiri kartu (menandai prioritas tugas)
const priorityBorder: Record<string, string> = {
  low: "border-l-emerald-500",
  medium: "border-l-amber-500",
  high: "border-l-red-600",
};

export default function TaskCard({ task, onEdit, onDelete, onMove }: TaskCardProps) {
  const canDrag = useFinePointer();
  const priority = "priority" in task && typeof task.priority === "string"
    ? task.priority
    : "medium";
  const dueDate = "dueDate" in task && typeof task.dueDate === "string"
    ? task.dueDate
    : undefined;

const isOverdue = (() => {
  if (!dueDate || task.status === "done") return false;
  const due = new Date(dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today;
})();

  return (
 <div
      draggable={canDrag}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      className={`select-none [-webkit-touch-callout:none] ${canDrag ? "cursor-grab active:cursor-grabbing" : ""} rounded-lg border-l-4 bg-white p-3 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md ${priorityBorder[priority]}`}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <h3 className="font-semibold text-slate-800">{task.title}</h3>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${priorityBadge[priority]}`}
        >
          {priority}
        </span>
      </div>

      {"description" in task && typeof task.description === "string" && task.description && (
        <p className="mb-3 text-sm text-slate-600">{task.description}</p>
      )}

{dueDate && (
  <div className="mb-3 flex flex-wrap items-center gap-2">
    <p className="font-mono text-xs text-zinc-600">
      Tenggat:{" "}
      {new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date(dueDate))}
    </p>
    {isOverdue && (
      <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">
        Terlambat
      </span>
    )}
  </div>
)}

      {!canDrag && (
        <label className="mt-3 block text-xs font-medium text-slate-600">
          Pindah ke
          <select
            value={task.status}
            onChange={(e) => onMove(task.id, e.target.value as TaskStatus)}
            className="mt-1 min-h-11 w-full rounded-lg border border-zinc-400 bg-white px-3 text-sm text-zinc-900"
          >
            {columns.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
        </label>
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
