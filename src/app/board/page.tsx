import { Suspense } from "react";
import Board from "@/app/components/board/board";
import Header from "@/app/layout/header";
import { requireServerSession } from "@/lib/session";

async function ProtectedBoard() {
  const session = await requireServerSession();

  return (
    <>
      <Header userName={session.user.name} userEmail={session.user.email} />
      <main>
        <Board />
      </main>
    </>
  );
}

export default function BoardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f5f0] text-sm text-zinc-600">
          Memuat papan tugas...
        </div>
      }
    >
      <ProtectedBoard />
    </Suspense>
  );
}
