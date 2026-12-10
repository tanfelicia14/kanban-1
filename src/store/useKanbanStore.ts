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
  aiBreakdownSaveResponseSchema,
  aiBreakdownSchema,
  taskResponseSchema,
  tasksListResponseSchema,
  type AiBreakdownItem,
  type CreateTaskInput,
  type Task,
  type TaskStatus,
  type UpdateTaskInput,
} from "@/schemas/task";

type Board = z.infer<typeof boardResponseSchema>;

export interface TaskMove {
id: string;
position: number;
status?: TaskStatus; // kosong = tetap di kolom yang sama
}

type MoveOutcome =
  | { ok: true; task: Task }
  | { ok: false; error: string; status: number };
export type AiStatus = "idle" | "loading" | "error" | "saved";
export interface AiPreviewItem extends AiBreakdownItem {
  selected: boolean;
}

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
  aiPreview: AiPreviewItem[];
  aiStatus: AiStatus;
  aiError: string | null;
  fetchBoards: () => Promise<void>;
  selectBoard: (id: string) => Promise<void>;
  createBoard: (title: string) => Promise<ActionResult>;
  fetchTasks: () => Promise<void>;
  addTask: (input: CreateTaskInput) => Promise<ActionResult>;
  updateTask: (id: string, input: UpdateTaskInput) => Promise<ActionResult>;
  deleteTask: (id: string) => Promise<ActionResult>;
  moveTasks: (moves: TaskMove[]) => Promise<ActionResult>;
  requestBreakdown: (prompt: string, members?: string) => Promise<ActionResult>;
  updatePreviewItem: (
    index: number,
    patch: Partial<AiBreakdownItem>,
  ) => void;
  removePreviewItem: (index: number) => void;
  togglePreviewItem: (index: number) => void;
  saveBreakdown: (options?: {
    targetStatus?: "backlog" | "todo";
    newBoardTitle?: string;
  }) => Promise<ActionResult>;
  resetAiBreakdown: () => void;
  clearError: () => void;
  reset: () => void;
}

function mapAiHttpError(status: number, fallback: string): string {
  if (status === 401) return "Sesi berakhir. Silakan masuk ulang.";
  if (status === 404) return "Layanan pemecah tugas AI belum tersedia.";
  if (status === 429)
    return "Terlalu banyak permintaan AI. Tunggu sebentar lalu coba lagi.";
  return fallback;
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
  aiPreview: [],
  aiStatus: "idle",
  aiError: null,

  clearError: () => set({ error: null, errorStatus: null }),

  resetAiBreakdown: () =>
    set({ aiPreview: [], aiStatus: "idle", aiError: null }),

  reset: () =>
    set({
      boards: [],
      activeBoardId: null,
      isBoardsLoading: false,
      tasks: [],
      isLoading: false,
      error: null,
      errorStatus: null,
      aiPreview: [],
      aiStatus: "idle",
      aiError: null,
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
    const previousTasks = get().tasks;
    set((state) => ({
      error: null,
      errorStatus: null,
      tasks: state.tasks.map((task) =>
        task.id === id
          ? {
              ...task,
              ...(input.title !== undefined ? { title: input.title } : {}),
              ...(input.description !== undefined
                ? { description: input.description }
                : {}),
              ...(input.status !== undefined ? { status: input.status } : {}),
              ...(input.priority !== undefined
                ? { priority: input.priority }
                : {}),
              ...(input.dueDate !== undefined
                ? {
                    dueDate:
                      input.dueDate instanceof Date
                        ? input.dueDate.toISOString()
                        : input.dueDate,
                  }
                : {}),
              ...(input.assignee !== undefined
                ? { assignee: input.assignee }
                : {}),
              ...(input.isInnovation !== undefined
                ? { isInnovation: input.isInnovation }
                : {}),
              ...(input.position !== undefined
                ? { position: input.position }
                : {}),
            }
          : task,
      ),
    }));

    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!res.ok) {
        const err = await parseErrorResponse(res, "Gagal memperbarui task.");
        set({
          tasks: previousTasks,
          error: err.error,
          errorStatus: res.status,
        });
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
        set({ tasks: previousTasks, error: message, errorStatus: 500 });
        return { ok: false, error: message, status: 500 };
      }

      set((state) => ({
        tasks: state.tasks.map((task) => (task.id === id ? parsed.data : task)),
      }));
      return { ok: true };
    } catch {
      const message = "Tidak bisa terhubung ke server. Perubahan gagal disimpan.";
      set({ tasks: previousTasks, error: message, errorStatus: 0 });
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
  
  moveTasks: async (moves) => {
    if (moves.length === 0) return { ok: true };

    const byId = new Map(moves.map((m) => [m.id, m]));
    const snapshot = new Map(
      get().tasks.filter((t) => byId.has(t.id)).map((t) => [t.id, t]),
    );

    // 1) Optimistik: kartu dan badge langsung berubah
    set((state) => ({
      error: null,
      errorStatus: null,
      tasks: state.tasks.map((t) => {
        const m = byId.get(t.id);
        return m ? { ...t, position: m.position, status: m.status ?? t.status } : t;
      }),
    }));

    // 2) Sinkronkan ke server
    const results = await Promise.all(
      moves.map(async (m): Promise<MoveOutcome> => {
        try {
          const res = await fetch(`/api/tasks/${m.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              position: m.position,
              ...(m.status ? { status: m.status } : {}),
            }),
          });
          if (!res.ok) {
            const err = await parseErrorResponse(res, "Gagal memindahkan task.");
            return { ok: false, error: err.error, status: res.status };
          }
          const parsed = taskResponseSchema.safeParse(await res.json());
          if (!parsed.success) {
            return { ok: false, error: "Respons pemindahan task tidak valid.", status: 500 };
          }
          return { ok: true, task: parsed.data };
        } catch {
          return {
            ok: false,
            error: "Tidak bisa terhubung ke server. Perpindahan dibatalkan.",
            status: 0,
          };
        }
      }),
    );

    const saved = new Map<string, Task>();
    let failure: { error: string; status: number } | null = null;
    for (const r of results) {
      if (r.ok) saved.set(r.task.id, r.task);
      else failure ??= { error: r.error, status: r.status };
    }

    // 3) Gagal: kembalikan hanya kartu yang tadi dipindah
    if (failure) {
      const { error, status } = failure;
      set((state) => ({
        tasks: state.tasks.map((t) => snapshot.get(t.id) ?? t),
        error,
        errorStatus: status,
      }));
      return { ok: false, error, status };
    }

    // 4) Sukses: pakai data resmi dari server (updatedAt dll)
    set((state) => ({ tasks: state.tasks.map((t) => saved.get(t.id) ?? t) }));
    return { ok: true };
  },
  requestBreakdown: async (prompt, members) => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      const message = "Deskripsi tugas wajib diisi.";
      set({ aiStatus: "error", aiError: message });
      return { ok: false, error: message, status: 400 };
    }

    set({ aiStatus: "loading", aiError: null });
    try {
      const res = await fetch("/api/ai/breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmed,
          members: members?.trim() ?? "",
        }),
      });

      if (!res.ok) {
        const err = await parseErrorResponse(
          res,
          mapAiHttpError(res.status, "Gagal memecah tugas dengan AI."),
        );
        const message =
          res.status === 401 || res.status === 404 || res.status === 429
            ? mapAiHttpError(res.status, err.error)
            : err.error;
        set({ aiStatus: "error", aiError: message });
        return {
          ok: false,
          error: message,
          fieldErrors: err.fieldErrors,
          status: res.status,
        };
      }

      const raw: unknown = await res.json();
      const parsed = aiBreakdownSchema.safeParse(raw);
      if (!parsed.success) {
        const message = "Format hasil pemecahan AI tidak valid.";
        set({ aiStatus: "error", aiError: message });
        return { ok: false, error: message, status: 500 };
      }

      set({
        aiPreview: parsed.data.tasks.map((item) => ({
          ...item,
          selected: true,
        })),
        aiStatus: "idle",
        aiError: null,
      });
      return { ok: true };
    } catch {
      const message =
        "Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.";
      set({ aiStatus: "error", aiError: message });
      return { ok: false, error: message, status: 0 };
    }
  },

  updatePreviewItem: (index, patch) =>
    set((state) => ({
      aiPreview: state.aiPreview.map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      ),
    })),

  removePreviewItem: (index) =>
    set((state) => ({
      aiPreview: state.aiPreview.filter((_, i) => i !== index),
    })),

  togglePreviewItem: (index) =>
    set((state) => ({
      aiPreview: state.aiPreview.map((item, i) =>
        i === index ? { ...item, selected: !item.selected } : item,
      ),
    })),

  saveBreakdown: async (options) => {
    const boardId = get().activeBoardId;
    const newBoardTitle = options?.newBoardTitle?.trim() || undefined;
    const targetStatus = options?.targetStatus ?? "todo";

    if (!newBoardTitle && !boardId) {
      const message = "Belum ada board aktif.";
      set({ aiStatus: "error", aiError: message });
      return { ok: false, error: message, status: 400 };
    }

    const selectedItems = get().aiPreview.filter((item) => item.selected);
    if (selectedItems.length === 0) {
      const message = "Pilih minimal satu sub-task untuk disimpan.";
      set({ aiStatus: "error", aiError: message });
      return { ok: false, error: message, status: 400 };
    }

    set({ aiStatus: "loading", aiError: null });
    try {
      const res = await fetch("/api/ai/breakdown/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(newBoardTitle ? { newBoardTitle } : { boardId }),
          targetStatus,
          tasks: selectedItems.map(
            ({ title, description, priority, assignee, isInnovation }) => ({
              title,
              description,
              priority,
              assignee: assignee ?? null,
              isInnovation: Boolean(isInnovation),
            }),
          ),
        }),
      });

      if (!res.ok) {
        const err = await parseErrorResponse(
          res,
          mapAiHttpError(res.status, "Gagal menyimpan sub-task ke papan."),
        );
        const message =
          res.status === 401 || res.status === 404 || res.status === 429
            ? mapAiHttpError(res.status, err.error)
            : err.error;
        set({ aiStatus: "error", aiError: message });
        return {
          ok: false,
          error: message,
          fieldErrors: err.fieldErrors,
          status: res.status,
        };
      }

      const raw: unknown = await res.json().catch(() => null);
      const parsed = aiBreakdownSaveResponseSchema.safeParse(raw);
      if (parsed.success && parsed.data.board) {
        const createdBoard = parsed.data.board;
        set((state) => ({
          boards: [...state.boards, createdBoard],
          activeBoardId: createdBoard.id,
        }));
      }

      set({ aiStatus: "saved", aiError: null });
      await get().fetchTasks();
      return { ok: true };
    } catch {
      const message =
        "Tidak bisa terhubung ke server. Sub-task belum tersimpan.";
      set({ aiStatus: "error", aiError: message });
      return { ok: false, error: message, status: 0 };
    }
  },
}));