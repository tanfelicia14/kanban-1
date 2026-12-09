"use client";
import { useState } from "react";
import { useKanbanStore } from "@/store/useKanbanStore";

export default function BoardSwitcher() {
  const boards = useKanbanStore((s) => s.boards);
  const activeBoardId = useKanbanStore((s) => s.activeBoardId);
  const selectBoard = useKanbanStore((s) => s.selectBoard);
  const createBoard = useKanbanStore((s) => s.createBoard);

  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  async function handleCreate() {
    const trimmed = title.trim();
    if (!trimmed) return setError("Nama board wajib diisi.");
    const result = await createBoard(trimmed);
    if (result.ok) {
      setTitle("");
      setError("");
    } else {
      setError(result.error ?? "Gagal membuat board.");
    }
  }

  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold tracking-wide text-zinc-600 uppercase">
          Papan aktif
        </span>
        <select
          value={activeBoardId ?? ""}
          onChange={(e) => void selectBoard(e.target.value)}
          aria-label="Pilih board"
          className="min-h-[38px] cursor-pointer rounded-lg border border-zinc-300 bg-[#faf9f6] px-3 py-1.5 text-sm font-semibold text-zinc-900 focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
        >
          {boards.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nama papan baru..."
          aria-label="Nama papan baru"
          className="min-h-[38px] rounded-lg border border-zinc-300 bg-[#faf9f6] px-3 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
        />
        <button
          type="button"
          onClick={() => void handleCreate()}
          className="min-h-[38px] cursor-pointer rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-zinc-100"
        >
          + Buat papan
        </button>
        {error && (
          <span role="alert" className="text-xs font-medium text-red-700">
            {error}
          </span>
        )}
      </div>
    </div>
  );
}