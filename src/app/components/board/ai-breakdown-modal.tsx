"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertCircle, Loader2, Sparkles, Trash2 } from "lucide-react";
import type { TaskPriority } from "@/schemas/task";
import { useKanbanStore } from "@/store/useKanbanStore";
import { aiSparkleLottie, successCheckLottie } from "../../lib/lottie-animations";
import Button from "../../ui/button";
import LottieIcon from "../../ui/lottie-icon";
import Modal from "../../ui/modal";

interface AiBreakdownModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AiBreakdownModal({
  isOpen,
  onClose,
}: AiBreakdownModalProps) {
  const {
    aiPreview,
    aiStatus,
    aiError,
    requestBreakdown,
    updatePreviewItem,
    removePreviewItem,
    togglePreviewItem,
    saveBreakdown,
    resetAiBreakdown,
  } = useKanbanStore();

  const [prompt, setPrompt] = useState("");
  const shouldReduceMotion = useReducedMotion();
  const isBusy = aiStatus === "loading";
  const selectedCount = aiPreview.filter((item) => item.selected).length;

  const handleClose = () => {
    if (isBusy) return;
    setPrompt("");
    resetAiBreakdown();
    onClose();
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    await requestBreakdown(prompt);
  };

  const handleSave = async () => {
    const result = await saveBreakdown();
    if (result.ok) {
      setPrompt("");
      resetAiBreakdown();
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Pecah tugas dengan AI"
      size="lg"
    >
      <div className="flex flex-col gap-4">
        <form onSubmit={handleGenerate} className="flex flex-col gap-2.5">
          <label
            htmlFor="ai-breakdown-prompt"
            className="text-sm font-medium text-zinc-800"
          >
            Tugas besar yang ingin dipecah
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="ai-breakdown-prompt"
              type="text"
              maxLength={300}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isBusy}
              placeholder="Contoh: Bikin website toko online"
              className="min-h-[44px] flex-1 rounded-xl border border-zinc-400 bg-[#faf9f6] px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
            />
            <Button
              type="submit"
              disabled={isBusy || prompt.trim().length === 0}
              className="min-h-[44px] shrink-0 gap-1.5 rounded-xl"
            >
              {isBusy && aiPreview.length === 0 ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Memecah...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Pecah tugas</span>
                </>
              )}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <LottieIcon animationData={aiSparkleLottie} className="h-6 w-6" />
            <p className="text-xs text-zinc-600">
              AI menyiapkan maksimal 10 sub-task. Kamu bisa ubah, pilih, atau
              buang sebelum masuk ke To Do.
            </p>
          </div>
        </form>

        <AnimatePresence>
          {aiStatus === "error" && aiError && (
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
                aria-hidden="true"
              />
              <span>{aiError}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {isBusy && aiPreview.length === 0 && (
          <div className="space-y-2.5 border-t border-zinc-200 pt-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-16 animate-pulse rounded-xl border border-zinc-200 bg-[#faf9f6]"
              />
            ))}
          </div>
        )}

        {aiPreview.length > 0 && (
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col gap-3 border-t border-zinc-200 pt-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wide text-zinc-700 uppercase">
                Pratinjau sub-task ({selectedCount} dari {aiPreview.length}{" "}
                dipilih)
              </span>
              <span className="text-xs text-zinc-500">
                Masuk ke kolom To Do
              </span>
            </div>

            <div className="max-h-[42dvh] space-y-2.5 overflow-y-auto pr-1 [scrollbar-color:#c9c4b8_transparent] [scrollbar-width:thin]">
              <AnimatePresence initial={false}>
                {aiPreview.map((item, index) => (
                  <motion.div
                    key={index}
                    layout="position"
                    initial={
                      shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}
                    transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.24) }}
                    className={`rounded-xl border p-3 transition-colors ${
                      item.selected
                        ? "border-[#d8d4ca] bg-[#faf9f6]"
                        : "border-zinc-200 bg-zinc-50 opacity-65"
                    }`}
                  >
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={() => togglePreviewItem(index)}
                      aria-label={`Pilih ${item.title || `sub-task ${index + 1}`}`}
                      className="mt-2.5 h-4 w-4 shrink-0 cursor-pointer accent-[#c2410c]"
                    />

                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <input
                          type="text"
                          value={item.title}
                          maxLength={120}
                          onChange={(e) =>
                            updatePreviewItem(index, { title: e.target.value })
                          }
                          aria-label={`Judul sub-task ${index + 1}`}
                          placeholder="Judul sub-task"
                          className="min-h-[38px] min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm font-medium text-zinc-900 focus:border-[#1d4ed8] focus:outline-none"
                        />

                        <div className="flex items-center gap-1.5">
                          <select
                            value={item.priority}
                            onChange={(e) =>
                              updatePreviewItem(index, {
                                priority: e.target.value as TaskPriority,
                              })
                            }
                            aria-label={`Prioritas sub-task ${index + 1}`}
                            className="min-h-[38px] cursor-pointer rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-800 focus:border-[#1d4ed8] focus:outline-none"
                          >
                            <option value="low">Rendah</option>
                            <option value="medium">Sedang</option>
                            <option value="high">Tinggi</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => removePreviewItem(index)}
                            aria-label={`Hapus ${item.title || `sub-task ${index + 1}`}`}
                            className="inline-flex h-[38px] w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-white text-red-700 transition-colors hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={item.description ?? ""}
                        maxLength={1000}
                        onChange={(e) =>
                          updatePreviewItem(index, {
                            description: e.target.value,
                          })
                        }
                        aria-label={`Deskripsi sub-task ${index + 1}`}
                        placeholder="Catatan singkat (opsional)"
                        className="min-h-[34px] w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs text-zinc-700 placeholder:text-zinc-400 focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </div>
                  </div>
                </motion.div>
              ))}
              </AnimatePresence>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-zinc-200 pt-3">
              <Button
                type="button"
                variant="secondary"
                disabled={isBusy}
                onClick={handleClose}
              >
                Batal
              </Button>
              <Button
                type="button"
                disabled={isBusy || selectedCount === 0}
                onClick={() => void handleSave()}
                className="min-h-[42px] gap-1.5 rounded-xl"
              >
                {aiStatus === "saved" ? (
                  <>
                    <LottieIcon
                      animationData={successCheckLottie}
                      loop={false}
                      className="h-4 w-4"
                    />
                    <span>Tersimpan</span>
                  </>
                ) : isBusy ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <span>Simpan {selectedCount} kartu ke To Do</span>
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </Modal>
  );
}
