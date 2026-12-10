import type { z } from "zod";
import { create } from "zustand";
import {
  boardResponseSchema,
  boardsListResponseSchema,
} from "@/schemas/board";
import {
  apiErrorResponseSchema,
  type ApiErrorResponse,
} from "@/schemas/common";
import {
  taskResponseSchema,
  tasksListResponseSchema,
  type CreateTaskInput,
  type Task,
  type TaskStatus,
  type UpdateTaskInput,
} from "@/schemas/task";

type Board = z.infer<typeof boardResponseSchema>;

export interface TaskMove {
  id: string;
  position: number;
  status?: TaskStatus;
}

type MoveOutcome =
  | { ok: true; task: Task }
  | { ok: false; error: string; status: number };
export interface ActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  status?: number;
}

interface KanbanStore {
  boards: Board[];
  activeBoardId: string | null;
  isBoardsLoading: boolean;
  tasks: Task[];
  isLoading: boolean;
  error: string | null;
  errorStatus: number | null;
  fetchBoards: () => Promise<void>;
  selectBoard: (id: string) => Promise<void>;
  createBoard: (title: string) => Promise<ActionResult>;
  fetchTasks: () => Promise<void>;
  addTask: (input: CreateTaskInput) => Promise<ActionResult>;
  updateTask: (id: string, input: UpdateTaskInput) => Promise<ActionResult>;
  deleteTask: (id: string) => Promise<ActionResult>;
  clearError: () => void;
  reset: () => void;
  moveTask: (move: TaskMove) => Promise<MoveOutcome>;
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

export const useKanbanStore = create<KanbanStore>((set, get) => ({
  boards: [],
  activeBoardId: null,
  isBoardsLoading: false,
  tasks: [],
  isLoading: false,
  error: null,
  errorStatus: null,

  clearError: () => set({ error: null, errorStatus: null }),

  reset: () =>
    set({
      boards: [],
      activeBoardId: null,
      isBoardsLoading: false,
      tasks: [],
      isLoading: false,
      error: null,
      errorStatus: null,
    }),

  fetchBoards: async () => {
    if (get().isBoardsLoading) return; // cegah panggilan ganda (Strict Mode)
    set({ isBoardsLoading: true, error: null, errorStatus: null });
    try {
      const res = await fetch("/api/boards");
      if (res.status === 401) {
        set({
          boards: [],
          isBoardsLoading: false,
          error: "Sesi kamu berakhir. Silakan masuk ulang untuk melanjutkan.",
          errorStatus: 401,
        });
        return;
      }
      if (!res.ok) {
        const err = await parseErrorResponse(res, "Gagal memuat daftar board.");
        set({ isBoardsLoading: false, error: err.error, errorStatus: res.status });
        return;
      }

      const parsed = boardsListResponseSchema.safeParse(await res.json());
      if (!parsed.success) {
        set({
          isBoardsLoading: false,
          error: "Format data board dari server tidak sesuai.",
          errorStatus: 500,
        });
        return;
      }

      const boards = parsed.data;
      set({ boards, isBoardsLoading: false });

      // pertahankan pilihan yang masih valid, kalau tidak pakai board pertama
      const current = get().activeBoardId;
      const nextId = boards.some((b) => b.id === current)
        ? current
        : (boards[0]?.id ?? null);
      if (nextId) await get().selectBoard(nextId);
    } catch {
      set({
        isBoardsLoading: false,
        error: "Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.",
        errorStatus: 0,
      });
    }
  },

  selectBoard: async (id) => {
    set({ activeBoardId: id, tasks: [] }); // kosongkan agar task board lama tidak tampil
    await get().fetchTasks();
  },

  createBoard: async (title) => {
    set({ error: null, errorStatus: null });
    try {
      const res = await fetch("/api/boards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });

      if (!res.ok) {
        const err = await parseErrorResponse(res, "Gagal membuat board.");
        set({ error: err.error, errorStatus: res.status });
        return {
          ok: false,
          error: err.error,
          fieldErrors: err.fieldErrors,
          status: res.status,
        };
      }

      const parsed = boardResponseSchema.safeParse(await res.json());
      if (!parsed.success) {
        const message = "Respons board baru dari server tidak valid.";
        set({ error: message, errorStatus: 500 });
        return { ok: false, error: message, status: 500 };
      }

      set((state) => ({ boards: [...state.boards, parsed.data] }));
      await get().selectBoard(parsed.data.id);
      return { ok: true };
    } catch {
      const message = "Tidak bisa terhubung ke server. Board belum tersimpan.";
      set({ error: message, errorStatus: 0 });
      return { ok: false, error: message, status: 0 };
    }
  },

  fetchTasks: async () => {
    const boardId = get().activeBoardId;
    if (!boardId) return;

    set({ isLoading: true, error: null, errorStatus: null });
    try {
      const res = await fetch(`/api/tasks?boardId=${encodeURIComponent(boardId)}`);
      if (get().activeBoardId !== boardId) return; // user sudah pindah board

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
        set({ isLoading: false, error: err.error, errorStatus: res.status });
        return;
      }

      const raw: unknown = await res.json();
      if (get().activeBoardId !== boardId) return; // cek lagi setelah await kedua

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
      if (get().activeBoardId !== boardId) return;
      set({
        error: "Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.",
        errorStatus: 0,
        isLoading: false,
      });
    }
  },

  addTask: async (input) => {
    const boardId = get().activeBoardId;
    if (!boardId) {
      return { ok: false, error: "Belum ada board aktif.", status: 400 };
    }

    set({ error: null, errorStatus: null });
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, boardId }),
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

      // hanya tampilkan jika user masih di board yang sama
      if (get().activeBoardId === boardId) {
        set((state) => ({ tasks: [...state.tasks, parsed.data] }));
      }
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
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });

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

  moveTask: async ({ id, position, status }) => {
    set({ error: null, errorStatus: null });
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ position, ...(status ? { status } : {}) }),
      });

      if (!res.ok) {
        const err = await parseErrorResponse(res, "Gagal memindahkan task.");
        set({ error: err.error, errorStatus: res.status });
        return { ok: false, error: err.error, status: res.status };
      }

      const raw: unknown = await res.json();
      const parsed = taskResponseSchema.safeParse(raw);
      if (!parsed.success) {
        const message = "Respons pemindahan task tidak valid.";
        set({ error: message, errorStatus: 500 });
        return { ok: false, error: message, status: 500 };
      }

      set((state) => ({
        tasks: state.tasks.map((task) => (task.id === id ? parsed.data : task)),
      }));
      return { ok: true, task: parsed.data };
    } catch {
      const message = "Tidak bisa terhubung ke server. Task belum dipindahkan.";
      set({ error: message, errorStatus: 0 });
      return { ok: false, error: message, status: 0 };
    }
  },
}));