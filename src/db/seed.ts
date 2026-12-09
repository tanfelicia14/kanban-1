import { config } from "dotenv";
import { eq } from "drizzle-orm";

config({ path: ".env.local" });
config({ path: ".env" });

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Script seed hanya untuk environment development.");
  }

  const { db } = await import("./index");
  const { boards, tasks, user } = await import("./schema");
  const { auth } = await import("@/lib/auth");

  const demoEmail = "demo@lajur.dev";
  const demoPassword = "Password123";

  let existingUsers = await db
    .select()
    .from(user)
    .where(eq(user.email, demoEmail));

  if (existingUsers.length === 0) {
    await auth.api.signUpEmail({
      body: {
        name: "Akun Demo Deftly",
        email: demoEmail,
        password: demoPassword,
      },
    });
    existingUsers = await db
      .select()
      .from(user)
      .where(eq(user.email, demoEmail));
  }

  const owner = existingUsers[0];
  if (!owner) {
    throw new Error("Gagal menyiapkan user demo.");
  }

  let existingBoards = await db
    .select()
    .from(boards)
    .where(eq(boards.ownerId, owner.id));

  if (existingBoards.length === 0) {
    existingBoards = await db
      .insert(boards)
      .values({
        ownerId: owner.id,
        title: "Papan Utama",
      })
      .returning();
  }

  const board = existingBoards[0];
  if (!board) {
    throw new Error("Gagal menyiapkan board demo.");
  }

  const existingTasks = await db
    .select()
    .from(tasks)
    .where(eq(tasks.boardId, board.id));

  if (existingTasks.length === 0) {
    await db.insert(tasks).values([
      {
        boardId: board.id,
        userId: owner.id,
        title: "Siapkan skema Neon dan migrasi Drizzle",
        description: "Pastikan pooled DATABASE_URL dan DIRECT_URL terpisah.",
        status: "done",
        priority: "high",
        position: 0,
      },
      {
        boardId: board.id,
        userId: owner.id,
        title: "Verifikasi isolasi endpoint per userId",
        description: "Uji dua akun berbeda agar tidak saling akses task.",
        status: "in-progress",
        priority: "high",
        position: 0,
      },
      {
        boardId: board.id,
        userId: owner.id,
        title: "Cek skeleton loading dan error boundary",
        description: "Pastikan tombol Coba lagi memulihkan halaman.",
        status: "todo",
        priority: "medium",
        position: 0,
      },
    ]);
  }

  console.log(`Seed selesai untuk ${demoEmail} (board: ${board.id}).`);
}

main().catch((err) => {
  console.error("Gagal menjalankan seed:", err);
  process.exit(1);
});
