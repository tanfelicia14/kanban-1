"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, RotateCcw } from "lucide-react";

interface BoardErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function BoardError({ error, reset }: BoardErrorProps) {
  const router = useRouter();

  useEffect(() => {
    console.error("[BoardError]", error);
  }, [error]);

  const handleRetry = () => {
    reset();
    router.refresh();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f7f5f0] px-4">
      <div
        role="alert"
        className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-700">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-zinc-900">
          Papan tugas gagal dimuat
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
          Terjadi gangguan saat mengambil data papan tugasmu. Coba muat ulang
          bagian ini atau masuk kembali jika sesi sudah berakhir.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#c2410c] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#9a3412]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Coba lagi</span>
          </button>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100"
          >
            Ke halaman masuk
          </Link>
        </div>
      </div>
    </div>
  );
}
