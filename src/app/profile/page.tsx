import { Suspense } from "react";
import { eq } from "drizzle-orm";
import ProfileCard from "@/app/components/profile/profile-card";
import Header from "@/app/layout/header";
import { db } from "@/db";
import { account, tasks } from "@/db/schema";
import { requireServerSession } from "@/lib/session";
import ProfileLoading from "./loading";

async function ProtectedProfile() {
  const session = await requireServerSession();

  const [linkedAccounts, userTasks] = await Promise.all([
    db
      .select({ providerId: account.providerId })
      .from(account)
      .where(eq(account.userId, session.user.id)),
    db
      .select({
        status: tasks.status,
        priority: tasks.priority,
        dueDate: tasks.dueDate,
      })
      .from(tasks)
      .where(eq(tasks.userId, session.user.id)),
  ]);

  const providers = Array.from(
    new Set(linkedAccounts.map((item) => item.providerId)),
  );

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let todoCount = 0;
  let inProgressCount = 0;
  let doneCount = 0;
  let highPriorityCount = 0;
  let overdueCount = 0;

  for (const task of userTasks) {
    if (task.status === "todo") todoCount += 1;
    else if (task.status === "in-progress") inProgressCount += 1;
    else if (task.status === "done") doneCount += 1;

    if (task.priority === "high" && task.status !== "done") {
      highPriorityCount += 1;
    }

    if (task.dueDate && task.status !== "done") {
      const dueLocal = new Date(
        task.dueDate.getUTCFullYear(),
        task.dueDate.getUTCMonth(),
        task.dueDate.getUTCDate(),
      );
      if (dueLocal < todayStart) {
        overdueCount += 1;
      }
    }
  }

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
          createdAtLabel={createdAtLabel}
          stats={{
            total: userTasks.length,
            todo: todoCount,
            inProgress: inProgressCount,
            done: doneCount,
            highPriority: highPriorityCount,
            overdue: overdueCount,
          }}
        />
      </main>
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileLoading />}>
      <ProtectedProfile />
    </Suspense>
  );
}
