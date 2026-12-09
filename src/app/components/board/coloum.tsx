"use client";

import { useRef, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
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

export default function Column({
  column,
  index = 0,
  tasks,
  hasActiveFilter,
  onAdd,
  onEdit,
  onDelete,
  onMoveStatus,
}: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const listRef = useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = useState({ top: false, bottom: false });
  const meta = laneIndicator[column.id];

  const sortedTasks = [...tasks].sort((a, b) => a.position - b.position);

  const handleListScroll = () => {
    const el = listRef.current;
    if (!el) return;
    setScrollState({
      top: el.scrollTop > 6,
      bottom: el.scrollTop + el.clientHeight < el.scrollHeight - 6,
    });
  };

  return (
    <motion.section
      ref={setNodeRef}
      initial={{ opacity: 0.92, y: 12 }}
      animate={{ opacity: 1, y: 0, scale: isOver ? 1.01 : 1 }}
      transition={{
        duration: 0.28,
        delay: index * 0.05,
        ease: [0.22, 1, 0.36, 1],
        scale: { type: "spring", stiffness: 360, damping: 28 },
      }}
      aria-label={`Lajur ${column.title}`}
      className={`flex h-[440px] w-[84vw] max-w-[330px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border p-3.5 transition-colors sm:h-[480px] sm:w-auto sm:max-w-none xl:h-[520px] ${
        isOver
          ? "border-[#1d4ed8] bg-[#e5eaf5]"
          : "border-[#d8d4ca] bg-[#eae8e1]"
      }`}
    >
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2 border-b border-[#d8d4ca] pb-2.5">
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
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-zinc-400 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-900 transition-all duration-150 hover:bg-zinc-100 active:scale-[0.95] md:px-2 lg:px-2.5 sm:min-h-[36px]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tambah</span>
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-4 bg-gradient-to-b from-[#eae8e1] to-transparent transition-opacity duration-200 ${
            scrollState.top ? "opacity-100" : "opacity-0"
          }`}
        />
        <div
          ref={listRef}
          onScroll={handleListScroll}
          className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain scroll-smooth pr-1 [scrollbar-color:#c9c4b8_transparent] [scrollbar-width:thin]"
        >
          <SortableContext
            items={sortedTasks.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {sortedTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onMoveStatus={onMoveStatus}
                />
              ))}
            </AnimatePresence>
          </SortableContext>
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
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-5 bg-gradient-to-t from-[#eae8e1] to-transparent transition-opacity duration-200 ${
            scrollState.bottom || (sortedTasks.length > 3 && !scrollState.top)
              ? "opacity-100"
              : "opacity-0"
          }`}
        />
      </div>
    </motion.section>
  );
}
