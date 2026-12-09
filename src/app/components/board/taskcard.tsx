"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion, useReducedMotion } from "motion/react";
import { Calendar, GripVertical, Pencil, Trash2, User } from "lucide-react";
import type { Task, TaskPriority, TaskStatus } from "@/types/task";

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onMoveStatus: (id: string, status: TaskStatus) => void;
  isOverlay?: boolean;
}

const priorityMeta: Record<
  TaskPriority,
  { label: string; badgeClass: string }
> = {
  low: {
    label: "Rendah",
    badgeClass: "border border-zinc-300 bg-zinc-100 text-zinc-700",
  },
  medium: {
    label: "Sedang",
    badgeClass: "border border-amber-200 bg-amber-100 text-amber-800",
  },
  high: {
    label: "Tinggi",
    badgeClass: "border border-red-200 bg-red-100 text-red-800",
  },
};

export function isTaskOverdue(
  task: Pick<Task, "dueDate" | "status">,
): boolean {
  if (!task.dueDate || task.status === "done") return false;
  const datePart = task.dueDate.slice(0, 10);
  const [year, month, day] = datePart.split("-").map(Number);
  if (!year || !month || !day) return false;

  const dueLocal = new Date(year, month - 1, day);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return dueLocal < todayStart;
}

function formatDueDate(isoDate: string): string {
  const datePart = isoDate.slice(0, 10);
  const [year, month, day] = datePart.split("-").map(Number);
  const parsed =
    year && month && day ? new Date(year, month - 1, day) : new Date(isoDate);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

const quickMoveTargets: Record<
  TaskStatus,
  Array<{ status: TaskStatus; label: string }>
> = {
  backlog: [{ status: "todo", label: "Ke To Do" }],
  todo: [{ status: "in-progress", label: "Kerjakan" }],
  "in-progress": [
    { status: "todo", label: "Ke To Do" },
    { status: "done", label: "Selesai" },
  ],
  done: [{ status: "in-progress", label: "Buka lagi" }],
};

export default function TaskCard({
  task,
  onEdit,
  onDelete,
  onMoveStatus,
  isOverlay = false,
}: TaskCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const overdue = isTaskOverdue(task);
  const priority = priorityMeta[task.priority];
  const moves = quickMoveTargets[task.status];

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, disabled: isOverlay });

  const sortableStyle = isOverlay
    ? undefined
    : {
        transform: CSS.Translate.toString(transform),
        transition,
      };

  const cardTransition = shouldReduceMotion
    ? { duration: 0.16, ease: "easeOut" as const }
    : { type: "spring" as const, stiffness: 380, damping: 30 };

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={sortableStyle}
      data-task-id={task.id}
      className={isDragging && !isOverlay ? "opacity-35" : ""}
    >
      <motion.article
        initial={isOverlay ? false : { opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{
          opacity: 0,
          scale: 0.95,
          transition: { duration: 0.14, ease: "easeOut" },
        }}
        whileHover={shouldReduceMotion || isOverlay ? undefined : { y: -2 }}
        transition={cardTransition}
        onPointerDown={
          isOverlay
            ? undefined
            : (e) => {
                (
                  listeners?.onPointerDown as
                    | React.PointerEventHandler<HTMLElement>
                    | undefined
                )?.(e);
              }
        }
        className={`cursor-grab touch-none rounded-xl border border-[#d8d4ca] bg-white p-3.5 transition-colors hover:border-zinc-500 active:cursor-grabbing ${
          task.isInnovation ? "border-l-4 border-l-[#c2410c]" : ""
        }`}
      >
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[11px] font-semibold ${priority.badgeClass}`}
            >
              {priority.label}
            </span>
            {task.isInnovation && (
              <span className="inline-flex items-center rounded-sm border border-orange-200 bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-[#c2410c]">
                Inovasi utama
              </span>
            )}
            {overdue && (
              <span className="inline-flex items-center rounded-sm border border-red-300 bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                Terlambat
              </span>
            )}
          </div>
          {!isOverlay && (
            <button
              type="button"
              aria-label={`Seret ${task.title}`}
              {...attributes}
              {...listeners}
              className="-mt-0.5 -mr-1 inline-flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 active:cursor-grabbing"
            >
              <GripVertical className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <h3 className="text-sm leading-snug font-semibold text-zinc-900">
          {task.title}
        </h3>

        {task.description && (
          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-zinc-600">
            {task.description}
          </p>
        )}

        {(task.dueDate || task.assignee) && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            {task.dueDate && (
              <div
                className={`flex items-center gap-1.5 text-xs ${
                  overdue ? "font-medium text-red-800" : "text-zinc-600"
                }`}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Tenggat: {formatDueDate(task.dueDate)}</span>
              </div>
            )}
            {task.assignee && (
              <span className="inline-flex items-center gap-1 rounded-sm border border-zinc-200 bg-[#f3f2ee] px-2 py-0.5 text-[11px] font-medium text-zinc-800">
                <User className="h-3 w-3 shrink-0 text-zinc-600" aria-hidden="true" />
                <span>{task.assignee}</span>
              </span>
            )}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {moves.map((move) => (
              <button
                key={move.status}
                type="button"
                onClick={() => onMoveStatus(task.id, move.status)}
                aria-label={`Pindahkan ${task.title} ke ${move.label}`}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-zinc-300 bg-[#f3f2ee] px-2.5 py-1 text-xs font-medium text-zinc-800 transition-all duration-150 hover:border-zinc-500 hover:bg-zinc-200/70 active:scale-[0.95] sm:min-h-[34px]"
              >
                {move.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label={`Edit ${task.title}`}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 transition-all duration-150 hover:bg-zinc-100 active:scale-[0.95] sm:min-h-[34px]"
            >
              <Pencil className="h-3 w-3" aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(task.id)}
              aria-label={`Hapus ${task.title}`}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800 transition-all duration-150 hover:bg-red-100 active:scale-[0.95] sm:min-h-[34px]"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Hapus</span>
            </button>
          </div>
        </div>
      </motion.article>
    </div>
  );
}
