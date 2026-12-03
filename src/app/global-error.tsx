"use client";

import { useEffect } from "react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("[GlobalError]", error);
  }, [error]);

  return (
    <html lang="id">
      <body className="flex min-h-screen items-center justify-center bg-[#f7f5f0] px-4 font-sans text-zinc-900 antialiased">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <h1 className="text-xl font-bold text-zinc-900">
            Aplikasi mengalami gangguan
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            Terjadi kesalahan sistem saat memuat aplikasi. Pastikan konfigurasi
            server dan koneksi database aktif, lalu coba lagi.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 inline-flex min-h-[44px] items-center rounded-xl bg-[#c2410c] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#9a3412]"
          >
            Coba lagi
          </button>
        </div>
      </body>
    </html>
  );
}
