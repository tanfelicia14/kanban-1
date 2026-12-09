"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Loader2, LogOut } from "lucide-react";
import LajurLogo from "@/app/components/brand/lajur-logo";
import { authClient } from "@/lib/auth-client";
import { useKanbanStore } from "@/store/useKanbanStore";

interface HeaderProps {
  userName: string;
  userEmail: string;
}

function getInitials(name: string, email: string): string {
  const source = (name || email).trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

const NAV_ITEMS = [
  { href: "/board", label: "Papan Tugas" },
  { href: "/profile", label: "Profil" },
] as const;

export default function Header({ userName, userEmail }: HeaderProps) {
  const pathname = usePathname();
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

  const initials = getInitials(userName, userEmail);

  return (
    <header className="sticky top-0 z-30 border-b border-[#d8d4ca] bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-5">
          <Link
            href="/board"
            className="inline-flex min-h-[44px] items-center rounded-lg pr-1"
          >
            <LajurLogo tone="dark" size="sm" />
          </Link>

          <LayoutGroup id="header-nav">
            <nav
              aria-label="Navigasi utama"
              className="hidden items-center gap-1 rounded-lg border border-zinc-200 bg-[#f3f2ee] p-1 sm:flex"
            >
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative inline-flex min-h-[36px] items-center rounded-md px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                      active
                        ? "text-white"
                        : "text-zinc-700 hover:text-zinc-900"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="header-nav-pill"
                        transition={
                          shouldReduceMotion
                            ? { duration: 0.16, ease: "easeOut" }
                            : { type: "spring", stiffness: 420, damping: 32 }
                        }
                        className="absolute inset-0 rounded-md bg-[#111113]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </LayoutGroup>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/profile"
            className={`hidden min-h-[40px] items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors sm:inline-flex ${
              pathname === "/profile"
                ? "border-[#1d4ed8] bg-blue-50/50"
                : "border-zinc-300 bg-[#f3f2ee] hover:border-zinc-400"
            }`}
          >
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#111113] text-[10px] font-bold text-white"
            >
              {initials}
            </span>
            <span className="max-w-[150px] truncate text-xs font-semibold text-zinc-900">
              {userName || userEmail}
            </span>
          </Link>

          <motion.button
            type="button"
            disabled={isLoggingOut}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            onClick={handleLogout}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-zinc-400 bg-white px-3.5 py-2 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[40px]"
          >
            {isLoggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isLoggingOut ? "Keluar..." : "Keluar"}</span>
          </motion.button>
        </div>

        {/* Mobile sub-nav */}
        <nav
          aria-label="Navigasi mobile"
          className="grid w-full grid-cols-2 gap-1.5 border-t border-zinc-200 pt-2.5 sm:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex min-h-[44px] items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[#111113] text-white"
                    : "border border-zinc-300 bg-[#f3f2ee] text-zinc-800"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
