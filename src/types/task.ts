import { TaskStatus } from "@/app/types/kanban";

export type {
  CreateTaskInput,
  TaskFormValues,
  TaskPriority,
  TaskStatus,
  UpdateTaskInput,
} from "@/schemas/task";
export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  position: number;   
}