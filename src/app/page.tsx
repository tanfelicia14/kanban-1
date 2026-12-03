import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/session";

async function RootEntry() {
  const session = await getServerSession();
  return redirect(session ? "/board" : "/login");
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f5f0] text-sm text-zinc-600">
          Memeriksa sesi...
        </div>
      }
    >
      <RootEntry />
    </Suspense>
  );
}
