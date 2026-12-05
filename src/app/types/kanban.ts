import type { TaskStatus } from "@/types/task";

export type {
  Task,
  TaskStatus,
  TaskPriority,
  CreateTaskInput,
  UpdateTaskInput,
} from "@/types/task";

export type ColumnId = TaskStatus;

export interface Column {
  id: TaskStatus;
  title: string;
}
