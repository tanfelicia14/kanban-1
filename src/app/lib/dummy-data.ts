import type { Column } from "../types/kanban";

export const columns: Column[] = [
  { id: "backlog", title: "Backlog" },
  { id: "todo", title: "To Do" },
  { id: "in-progress", title: "Doing" },
  { id: "done", title: "Done" },
];
