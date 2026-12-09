"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Calendar, CheckCircle2, Loader2, LogOut, ShieldCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useKanbanStore } from "@/store/useKanbanStore";

interface ProfileStats {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  highPriority: number;
  overdue: number;
}

interface ProfileCardProps {
  name: string;
  email: string;
  image: string | null;
  providers: string[];
  createdAtLabel: string;
  stats: ProfileStats;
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
  createdAtLabel,
  stats,
}: ProfileCardProps) {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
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

  const donePct =
    stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
  const doneWidth = stats.total > 0 ? (stats.done / stats.total) * 100 : 0;
  const inProgressWidth =
    stats.total > 0
      ? Math.min(100 - doneWidth, (stats.inProgress / stats.total) * 100)
      : 0;

  const laneRows = [
    {
      label: "To Do",
      count: stats.todo,
      barColor: "bg-[#111113]",
      dotColor: "bg-[#111113]",
    },
    {
      label: "Doing",
      count: stats.inProgress,
      barColor: "bg-[#1d4ed8]",
      dotColor: "bg-[#1d4ed8]",
    },
    {
      label: "Done",
      count: stats.done,
      barColor: "bg-[#15803d]",
      dotColor: "bg-[#15803d]",
    },
  ];

  const barTransition = shouldReduceMotion
    ? { duration: 0.2, ease: "easeOut" as const }
    : { type: "spring" as const, stiffness: 260, damping: 28 };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top Identity Banner */}
      <motion.section
        initial={shouldReduceMotion ? false : { opacity: 0.92, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-xl border border-[#d8d4ca] bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image}
                alt={`Foto profil ${name}`}
                className="h-14 w-14 rounded-xl border border-zinc-300 object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#111113] text-base font-bold text-white"
              >
                {getInitials(name, email)}
              </div>
            )}

            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold text-zinc-900">
                {name}
              </h1>
              <p className="truncate text-sm text-zinc-600">{email}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-zinc-600">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Bergabung sejak {createdAtLabel}</span>
              </p>
            </div>
          </div>

          <Link
            href="/board"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#111113] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#27272a]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Papan</span>
          </Link>
        </div>
      </motion.section>

      {/* Middle 2-Zone Grid */}
      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* Left: Real Task Breakdown */}
        <motion.section
          initial={shouldReduceMotion ? false : { opacity: 0.92, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-xl border border-[#d8d4ca] bg-white p-5 sm:p-6 md:col-span-2"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-zinc-200 pb-4">
            <div>
              <h2 className="text-base font-bold text-zinc-900">
                Ringkasan tugas akun
              </h2>
              <p className="mt-0.5 text-xs text-zinc-600">
                {stats.total === 0
                  ? "Belum ada tugas yang dibuat di papanmu."
                  : `${stats.done} dari ${stats.total} tugas sudah selesai.`}
              </p>
            </div>
            <span className="font-mono text-lg font-bold text-[#1d4ed8] tabular-nums">
              {donePct}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Persentase penyelesaian tugas akun"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={donePct}
            className="mt-4 flex h-2.5 w-full overflow-hidden rounded-sm bg-[#e6e3db]"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${doneWidth}%` }}
              transition={barTransition}
              className="h-full bg-[#1d4ed8]"
            />
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${inProgressWidth}%` }}
              transition={barTransition}
              className="h-full bg-zinc-400"
            />
          </div>

          <div className="mt-6 space-y-3.5">
            {laneRows.map((row) => {
              const rowPct =
                stats.total > 0 ? Math.round((row.count / stats.total) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold text-zinc-800">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-xs ${row.dotColor}`}
                      />
                      {row.label}
                    </span>
                    <span className="font-mono font-semibold text-zinc-700 tabular-nums">
                      {row.count} ({rowPct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-xs bg-[#f3f2ee]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${rowPct}%` }}
                      transition={barTransition}
                      className={`h-full ${row.barColor}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {(stats.highPriority > 0 || stats.overdue > 0) && (
            <div className="mt-6 flex flex-wrap gap-2 border-t border-zinc-200 pt-4 text-xs">
              {stats.highPriority > 0 && (
                <span className="inline-flex items-center rounded-md border border-zinc-300 bg-[#f3f2ee] px-2.5 py-1 font-semibold text-zinc-900">
                  Prioritas tinggi aktif: {stats.highPriority}
                </span>
              )}
              {stats.overdue > 0 && (
                <span className="inline-flex items-center rounded-md border border-red-300 bg-red-100 px-2.5 py-1 font-semibold text-red-800">
                  Melewati tenggat: {stats.overdue}
                </span>
              )}
            </div>
          )}
        </motion.section>

        {/* Right: Connected Methods & Sign Out */}
        <motion.aside
          initial={shouldReduceMotion ? false : { opacity: 0.92, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col justify-between rounded-xl border border-[#d8d4ca] bg-[#eae8e1] p-5 sm:p-6"
        >
          <div>
            <div className="flex items-center gap-2 border-b border-[#d4cfc4] pb-3">
              <ShieldCheck className="h-4 w-4 text-zinc-800" aria-hidden="true" />
              <h2 className="text-sm font-bold text-zinc-900">
                Metode login terhubung
              </h2>
            </div>

            <div className="mt-4 space-y-2">
              {providers.length > 0 ? (
                providers.map((provider) => (
                  <div
                    key={provider}
                    className="flex items-center justify-between rounded-lg border border-[#d4cfc4] bg-white px-3 py-2.5 text-xs font-semibold text-zinc-900"
                  >
                    <span>{formatProviderName(provider)}</span>
                    <CheckCircle2
                      className="h-4 w-4 text-[#15803d]"
                      aria-hidden="true"
                    />
                  </div>
                ))
              ) : (
                <p className="text-xs leading-relaxed text-zinc-600">
                  Belum ada metode login tercatat.
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-[#d4cfc4] pt-4">
            <motion.button
              type="button"
              disabled={isLoggingOut}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              onClick={handleLogout}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-900 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isLoggingOut ? "Sedang keluar..." : "Keluar dari Akun"}</span>
            </motion.button>
          </div>
        </motion.aside>
      </div>
    </div>
  );
}
