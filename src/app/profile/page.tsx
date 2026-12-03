import { Suspense } from "react";
import { count, eq } from "drizzle-orm";
import ProfileCard from "@/app/components/profile/profile-card";
import Header from "@/app/layout/header";
import { db } from "@/db";
import { account, task } from "@/db/schema";
import { requireServerSession } from "@/lib/session";

async function ProtectedProfile() {
  const session = await requireServerSession();

  const [linkedAccounts, taskStats] = await Promise.all([
    db
      .select({ providerId: account.providerId })
      .from(account)
      .where(eq(account.userId, session.user.id)),
    db
      .select({ total: count() })
      .from(task)
      .where(eq(task.ownerId, session.user.id)),
  ]);

  const providers = Array.from(
    new Set(linkedAccounts.map((item) => item.providerId)),
  );
  const taskCount = Number(taskStats[0]?.total ?? 0);

  const createdAt = session.user.createdAt
    ? new Date(session.user.createdAt)
    : new Date();
  const createdAtLabel = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(createdAt);

  return (
    <>
      <Header userName={session.user.name} userEmail={session.user.email} />
      <main>
        <ProfileCard
          name={session.user.name}
          email={session.user.email}
          image={session.user.image ?? null}
          providers={providers}
          taskCount={taskCount}
          createdAtLabel={createdAtLabel}
        />
      </main>
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f5f0] text-sm text-zinc-600">
          Memuat profil...
        </div>
      }
    >
      <ProtectedProfile />
    </Suspense>
  );
}
