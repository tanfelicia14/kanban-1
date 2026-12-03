import { create } from "zustand";
import type {
  CreateTaskInput,
  Task,
  UpdateTaskInput,
} from "@/types/task";

interface KanbanStore {
  tasks: Task[];
  isLoading: boolean;
  error: string | null;
  fetchTasks: () => Promise<void>;
  addTask: (input: CreateTaskInput) => Promise<boolean>;
  updateTask: (id: string, input: UpdateTaskInput) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
  reset: () => void;
}

export const useKanbanStore = create<KanbanStore>((set) => ({
  tasks: [],
  isLoading: false,
  error: null,

  reset: () => set({ tasks: [], isLoading: false, error: null }),

  fetchTasks: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch("/api/tasks");
      if (res.status === 401) {
        set({ tasks: [], isLoading: false, error: "Sesi berakhir. Silakan masuk ulang." });
        return;
      }
      if (!res.ok) {
        throw new Error("Gagal memuat daftar task.");
      }
      const data: Task[] = await res.json();
      set({ tasks: data, isLoading: false });
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Terjadi kesalahan jaringan.",
        isLoading: false,
      });
    }
  },

  addTask: async (input) => {
    set({ error: null });
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const data: Task & { error?: string } = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Gagal menambahkan task.");
      }

      set((state) => ({
        tasks: [...state.tasks, data],
      }));
      return true;
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Gagal menambahkan task.",
      });
      return false;
    }
  },

  updateTask: async (id, input) => {
    set({ error: null });
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const data: Task & { error?: string } = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Gagal memperbarui task.");
      }

      set((state) => ({
        tasks: state.tasks.map((task) => (task.id === id ? data : task)),
      }));
      return true;
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Gagal memperbarui task.",
      });
      return false;
    }
  },

  deleteTask: async (id) => {
    set({ error: null });
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
      });

      const data: { error?: string } = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Gagal menghapus task.");
      }

      set((state) => ({
        tasks: state.tasks.filter((task) => task.id !== id),
      }));
      return true;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Gagal menghapus task.",
      });
      return false;
    }
  },
}));
