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
    <div className="flex items-center gap-2">
      <select
        value={activeBoardId ?? ""}
        onChange={(e) => void selectBoard(e.target.value)}
        aria-label="Pilih board"
        className="rounded border px-2 py-1"
      >
        {boards.map((b) => (
          <option key={b.id} value={b.id}>
            {b.title}
          </option>
        ))}
      </select>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Board baru…"
        className="rounded border px-2 py-1"
      />
      <button onClick={() => void handleCreate()} className="rounded border px-3 py-1">
        Buat
      </button>
      {error && (
        <span role="alert" className="text-sm text-red-600">
          {error}
        </span>
      )}
    </div>
  );
}