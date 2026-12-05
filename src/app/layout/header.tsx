"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, LogOut, User } from "lucide-react";
import LajurLogo from "@/app/components/brand/lajur-logo";
import { authClient } from "@/lib/auth-client";
import { useKanbanStore } from "@/store/useKanbanStore";

interface HeaderProps {
  userName: string;
  userEmail: string;
}

export default function Header({ userName, userEmail }: HeaderProps) {
  const pathname = usePathname();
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
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/board"
            className="inline-flex min-h-[44px] items-center rounded-lg pr-1"
          >
            <LajurLogo tone="dark" size="sm" />
          </Link>

          <nav aria-label="Navigasi utama" className="flex items-center gap-1.5">
            <Link
              href="/board"
              className={`inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                pathname === "/board"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              Papan Tugas
            </Link>
            <Link
              href="/profile"
              className={`inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                pathname === "/profile"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              Profil
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/profile"
            className="hidden min-h-[44px] items-center gap-2 rounded-lg border border-zinc-200 bg-[#f7f5f0] px-3 py-1.5 text-left transition-colors hover:border-zinc-300 sm:inline-flex"
          >
            <User className="h-4 w-4 text-zinc-700" aria-hidden="true" />
            <span className="max-w-[160px] truncate text-xs font-medium text-zinc-800">
              {userName || userEmail}
            </span>
          </Link>

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isLoggingOut ? "Keluar..." : "Keluar"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
