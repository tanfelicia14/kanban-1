import { Suspense } from "react";
import Board from "@/app/components/board/board";
import Header from "@/app/layout/header";
import { requireServerSession } from "@/lib/session";
import BoardLoading from "./loading";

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
    <Suspense fallback={<BoardLoading />}>
      <ProtectedBoard />
    </Suspense>
  );
}
