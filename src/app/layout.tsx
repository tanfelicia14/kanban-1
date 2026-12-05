import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lajur | Papan Kanban Tim",
  description:
    "Atur prioritas kerja, pantau progres tiap lajur, dan simpan tugas tim dalam satu ruang.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#f7f5f0] text-zinc-900 antialiased"
      >
        {children}
      </body>
    </html>
  );
}
