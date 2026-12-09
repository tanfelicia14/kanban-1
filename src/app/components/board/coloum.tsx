"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";
import type { Task, TaskStatus } from "@/types/task";
import type { Column as ColumnType } from "../../types/kanban";
import TaskCard from "./taskcard";

interface ColumnProps {
  column: ColumnType;
  index?: number;
  tasks: Task[];
  hasActiveFilter: boolean;
  onAdd: (status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onMoveStatus: (id: string, status: TaskStatus) => void;
  onDropTask: (taskId: string, status: TaskStatus, targetIndex: number) => void;
}

const laneIndicator: Record<
  TaskStatus,
  { dot: string; countClass: string; emptyHint: string }
> = {
  backlog: {
    dot: "bg-zinc-500",
    countClass: "bg-zinc-200 text-zinc-800",
    emptyHint: "Untuk ide atau tugas yang belum dikerjakan.",
  },
  todo: {
    dot: "bg-[#111113]",
    countClass: "bg-zinc-200 text-zinc-900",
    emptyHint: "Belum ada tugas. Tambah satu untuk mulai.",
  },
  "in-progress": {
    dot: "bg-[#1d4ed8]",
    countClass: "bg-blue-100 text-blue-900",
    emptyHint: "Belum ada tugas berjalan. Pindahkan dari To Do.",
  },
  done: {
    dot: "bg-[#15803d]",
    countClass: "bg-emerald-100 text-emerald-900",
    emptyHint: "Belum ada tugas yang selesai.",
  },
};

function getDropIndex(
  e: React.DragEvent<HTMLElement>,
  draggedId: string,
): number {
  const cards = Array.from(
    e.currentTarget.querySelectorAll<HTMLElement>("[data-task-id]"),
  ).filter((el) => el.dataset.taskId !== draggedId);

  const index = cards.findIndex((el) => {
    const box = el.getBoundingClientRect();
    return e.clientY < box.top + box.height / 2;
  });

  return index === -1 ? cards.length : index; // -1 = taruh paling bawah
}

export default function Column({
  column,
  index = 0,
  tasks,
  hasActiveFilter,
  onAdd,
  onEdit,
  onDelete,
  onMoveStatus,
  onDropTask,
}: ColumnProps) {
  const [isOver, setIsOver] = useState(false);
  const meta = laneIndicator[column.id];

  const sortedTasks = [...tasks].sort((a, b) => a.position - b.position);

  return (
    <motion.section
      initial={{ opacity: 0.92, y: 12 }}
      animate={{ opacity: 1, y: 0, scale: isOver ? 1.01 : 1 }}
      transition={{
        duration: 0.28,
        delay: index * 0.05,
        ease: [0.22, 1, 0.36, 1],
        scale: { type: "spring", stiffness: 360, damping: 28 },
      }}
      aria-label={`Lajur ${column.title}`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsOver(false);
        const taskId = e.dataTransfer.getData("text/plain");
        if (taskId) onDropTask(taskId, column.id, getDropIndex(e, taskId));
      }}
      className={`flex min-h-[340px] flex-col rounded-xl border p-3.5 transition-colors ${
        isOver
          ? "border-[#1d4ed8] bg-[#e5eaf5]"
          : "border-[#d8d4ca] bg-[#eae8e1]"
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#d8d4ca] pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={`h-2.5 w-2.5 shrink-0 rounded-xs ${meta.dot}`}
          />
          <h2 className="whitespace-nowrap text-sm font-bold text-zinc-900">
            {column.title}
          </h2>
          <motion.span
            key={tasks.length}
            initial={{ scale: 0.85 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className={`rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ${meta.countClass}`}
          >
            {tasks.length}
          </motion.span>
        </div>

        <button
          type="button"
          onClick={() => onAdd(column.id)}
          aria-label={`Tambah tugas di ${column.title}`}
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-zinc-400 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-900 transition-colors hover:bg-zinc-100 md:px-2 lg:px-2.5 sm:min-h-[36px]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tambah</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-2.5">
        <AnimatePresence mode="popLayout" initial={false}>
          {sortedTasks.map((task) => (
            <div key={task.id} data-task-id={task.id}>
              <TaskCard
                task={task}
                onEdit={onEdit}
                onDelete={onDelete}
                onMoveStatus={onMoveStatus}
              />
            </div>
          ))}
        </AnimatePresence>
        {tasks.length === 0 && (
          <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-[#c9c4b8] px-4 py-8 text-center">
            <p className="text-xs leading-relaxed text-zinc-600">
              {hasActiveFilter
                ? "Tidak ada tugas yang cocok dengan filter aktif."
                : meta.emptyHint}
            </p>
            {!hasActiveFilter && (column.id === "todo" || column.id === "backlog") && (
              <button
                type="button"
                onClick={() => onAdd(column.id)}
                className="mt-3 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-400 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 transition-colors hover:bg-zinc-100"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Buat tugas pertama</span>
              </button>
            )}
          </div>
        )}
      </div>
    </motion.section>
  );
}
