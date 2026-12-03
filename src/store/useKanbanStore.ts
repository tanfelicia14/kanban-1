import { create } from "zustand";
import {
  apiErrorResponseSchema,
  type ApiErrorResponse,
} from "@/schemas/common";
import {
  taskResponseSchema,
  tasksListResponseSchema,
  type CreateTaskInput,
  type Task,
  type UpdateTaskInput,
} from "@/schemas/task";

export interface ActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  status?: number;
}

interface KanbanStore {
  tasks: Task[];
  isLoading: boolean;
  error: string | null;
  errorStatus: number | null;
  fetchTasks: () => Promise<void>;
  addTask: (input: CreateTaskInput) => Promise<ActionResult>;
  updateTask: (id: string, input: UpdateTaskInput) => Promise<ActionResult>;
  deleteTask: (id: string) => Promise<ActionResult>;
  clearError: () => void;
  reset: () => void;
}

async function parseErrorResponse(
  res: Response,
  fallbackMessage: string,
): Promise<ApiErrorResponse> {
  try {
    const json: unknown = await res.json();
    const parsed = apiErrorResponseSchema.safeParse(json);
    if (parsed.success) {
      return parsed.data;
    }
  } catch {
    // Abaikan jika body bukan JSON
  }
  return { error: fallbackMessage };
}

export const useKanbanStore = create<KanbanStore>((set) => ({
  tasks: [],
  isLoading: false,
  error: null,
  errorStatus: null,

  clearError: () => set({ error: null, errorStatus: null }),

  reset: () =>
    set({ tasks: [], isLoading: false, error: null, errorStatus: null }),

  fetchTasks: async () => {
    set({ isLoading: true, error: null, errorStatus: null });
    try {
      const res = await fetch("/api/tasks");
      if (res.status === 401) {
        set({
          tasks: [],
          isLoading: false,
          error: "Sesi kamu berakhir. Silakan masuk ulang untuk melanjutkan.",
          errorStatus: 401,
        });
        return;
      }
      if (!res.ok) {
        const err = await parseErrorResponse(res, "Gagal memuat daftar task.");
        set({
          isLoading: false,
          error: err.error,
          errorStatus: res.status,
        });
        return;
      }

      const raw: unknown = await res.json();
      const parsed = tasksListResponseSchema.safeParse(raw);
      if (!parsed.success) {
        set({
          isLoading: false,
          error: "Format data task dari server tidak sesuai.",
          errorStatus: 500,
        });
        return;
      }

      set({ tasks: parsed.data, isLoading: false, error: null, errorStatus: null });
    } catch {
      set({
        error: "Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.",
        errorStatus: 0,
        isLoading: false,
      });
    }
  },

  addTask: async (input) => {
    set({ error: null, errorStatus: null });
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!res.ok) {
        const err = await parseErrorResponse(res, "Gagal menambahkan task.");
        set({ error: err.error, errorStatus: res.status });
        return {
          ok: false,
          error: err.error,
          fieldErrors: err.fieldErrors,
          status: res.status,
        };
      }

      const raw: unknown = await res.json();
      const parsed = taskResponseSchema.safeParse(raw);
      if (!parsed.success) {
        const message = "Respons task baru dari server tidak valid.";
        set({ error: message, errorStatus: 500 });
        return { ok: false, error: message, status: 500 };
      }

      set((state) => ({
        tasks: [...state.tasks, parsed.data],
      }));
      return { ok: true };
    } catch {
      const message = "Tidak bisa terhubung ke server. Task belum tersimpan.";
      set({ error: message, errorStatus: 0 });
      return { ok: false, error: message, status: 0 };
    }
  },

  updateTask: async (id, input) => {
    set({ error: null, errorStatus: null });
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!res.ok) {
        const err = await parseErrorResponse(res, "Gagal memperbarui task.");
        set({ error: err.error, errorStatus: res.status });
        return {
          ok: false,
          error: err.error,
          fieldErrors: err.fieldErrors,
          status: res.status,
        };
      }

      const raw: unknown = await res.json();
      const parsed = taskResponseSchema.safeParse(raw);
      if (!parsed.success) {
        const message = "Respons pembaruan task tidak valid.";
        set({ error: message, errorStatus: 500 });
        return { ok: false, error: message, status: 500 };
      }

      set((state) => ({
        tasks: state.tasks.map((task) => (task.id === id ? parsed.data : task)),
      }));
      return { ok: true };
    } catch {
      const message = "Tidak bisa terhubung ke server. Perubahan gagal disimpan.";
      set({ error: message, errorStatus: 0 });
      return { ok: false, error: message, status: 0 };
    }
  },

  deleteTask: async (id) => {
    set({ error: null, errorStatus: null });
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const err = await parseErrorResponse(res, "Gagal menghapus task.");
        set({ error: err.error, errorStatus: res.status });
        return {
          ok: false,
          error: err.error,
          fieldErrors: err.fieldErrors,
          status: res.status,
        };
      }

      set((state) => ({
        tasks: state.tasks.filter((task) => task.id !== id),
      }));
      return { ok: true };
    } catch {
      const message = "Tidak bisa terhubung ke server. Task gagal dihapus.";
      set({ error: message, errorStatus: 0 });
      return { ok: false, error: message, status: 0 };
    }
  },
}));
