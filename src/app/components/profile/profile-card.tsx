"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useKanbanStore } from "@/store/useKanbanStore";

interface ProfileCardProps {
  name: string;
  email: string;
  image: string | null;
  providers: string[];
  taskCount: number;
  createdAtLabel: string;
}

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatProviderName(providerId: string): string {
  if (providerId === "credential") return "Email & Kata Sandi";
  if (providerId === "google") return "Google";
  if (providerId === "github") return "GitHub";
  if (providerId === "facebook") return "Facebook";
  return providerId;
}

export default function ProfileCard({
  name,
  email,
  image,
  providers,
  taskCount,
  createdAtLabel,
}: ProfileCardProps) {
  const router = useRouter();
  const resetStore = useKanbanStore((state) => state.reset);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authClient.signOut();
      resetStore();
      router.push("/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image}
                alt={`Foto profil ${name}`}
                className="h-14 w-14 rounded-full border border-zinc-200 object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-base font-bold text-white"
              >
                {getInitials(name, email)}
              </div>
            )}

            <div>
              <h1 className="text-xl font-bold text-zinc-900">{name}</h1>
              <p className="text-sm text-zinc-600">{email}</p>
            </div>
          </div>

          <Link
            href="/board"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-zinc-300 bg-[#f7f5f0] px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-200/70"
          >
            Kembali ke Papan
          </Link>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-zinc-200 bg-[#f7f5f0] p-4">
            <dt className="text-xs font-medium text-zinc-600">
              Total tugas di papanmu
            </dt>
            <dd className="mt-1 font-mono text-2xl font-bold text-zinc-900">
              {taskCount}
            </dd>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-[#f7f5f0] p-4">
            <dt className="text-xs font-medium text-zinc-600">
              Bergabung sejak
            </dt>
            <dd className="mt-1 text-base font-semibold text-zinc-900">
              {createdAtLabel}
            </dd>
          </div>
        </dl>

        <div className="mt-6">
          <h2 className="text-sm font-semibold text-zinc-900">
            Metode login terhubung
          </h2>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {providers.length > 0 ? (
              providers.map((provider) => (
                <span
                  key={provider}
                  className="inline-flex items-center rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800"
                >
                  {formatProviderName(provider)}
                </span>
              ))
            ) : (
              <span className="text-sm text-zinc-600">
                Belum ada metode login tercatat.
              </span>
            )}
          </div>
        </div>

        <div className="mt-8 flex justify-end border-t border-zinc-200 pt-5">
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isLoggingOut ? "Sedang keluar..." : "Keluar dari Akun"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
