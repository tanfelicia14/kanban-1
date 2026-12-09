import { config } from "dotenv";
import { and, asc, eq } from "drizzle-orm";

config({ path: ".env.local" });
config({ path: ".env" });

type DemoTaskSeed = {
  title: string;
  description: string;
  status: "backlog" | "todo" | "in-progress" | "done";
  priority: "low" | "medium" | "high";
  assignee: string | null;
  dueDate: string | null; // Format YYYY-MM-DD jika diisi
  isInnovation: boolean;
};

// Tanggal pitching: 2026-12-13. PIC diisi berdasarkan bukti riwayat Git; null jika belum ada keputusan.
const DEMO_TASKS: DemoTaskSeed[] = [
  {
    title: "Dashboard progres",
    description:
      "Halaman ringkasan untuk melihat jumlah kartu selesai di papan.",
    status: "backlog",
    priority: "medium",
    assignee: "Najwa",
    dueDate: null,
    isInnovation: false,
  },
  {
    title: "Notifikasi tenggat",
    description: "Pengingat untuk kartu yang mendekati tanggal tenggat.",
    status: "backlog",
    priority: "medium",
    assignee: null,
    dueDate: null,
    isInnovation: false,
  },
  {
    title: "Uji login Google dan GitHub",
    description:
      "Mengisi kredensial OAuth lalu menguji masuk lewat Google dan GitHub.",
    status: "todo",
    priority: "high",
    assignee: "Fabian",
    dueDate: "2026-12-13",
    isInnovation: false,
  },
  {
    title: "Pecah tugas dengan AI",
    description:
      "Endpoint dan pratinjau untuk memecah satu tugas besar menjadi sub-task.",
    status: "in-progress",
    priority: "high",
    assignee: "Fabian",
    dueDate: "2026-12-13",
    isInnovation: true,
  },
  {
    title: "Database Neon dan migrasi",
    description:
      "Menyiapkan PostgreSQL di Neon beserta skema dan migrasi Drizzle.",
    status: "done",
    priority: "high",
    assignee: "Fabian",
    dueDate: null,
    isInnovation: false,
  },
  {
    title: "Login dan akun (Better Auth)",
    description: "Daftar, masuk, keluar, dan sesi pengguna memakai Better Auth.",
    status: "done",
    priority: "high",
    assignee: "Fabian",
    dueDate: null,
    isInnovation: false,
  },
  {
    title: "Data tiap akun terpisah",
    description:
      "Membatasi seluruh query papan dan tugas berdasarkan userId di server.",
    status: "done",
    priority: "high",
    assignee: "Fabian",
    dueDate: null,
    isInnovation: false,
  },
  {
    title: "Validasi Zod end-to-end",
    description:
      "Menyamakan validasi form, skema API, dan tipe respons dengan Zod.",
    status: "done",
    priority: "medium",
    assignee: "Fabian",
    dueDate: null,
    isInnovation: false,
  },
  {
    title: "Drag-and-drop simpan urutan",
    description:
      "Memindahkan kartu antar kolom dan menyimpan posisi ke database.",
    status: "done",
    priority: "medium",
    assignee: "Felicia",
    dueDate: null,
    isInnovation: false,
  },
  {
    title: "Kolom Backlog, PIC, penanda inovasi",
    description:
      "Menambah kolom Backlog, penanggung jawab kartu, dan label inovasi utama.",
    status: "done",
    priority: "medium",
    assignee: "Fabian",
    dueDate: null,
    isInnovation: false,
  },
];

const STATUS_LABEL: Record<DemoTaskSeed["status"], string> = {
  backlog: "BACKLOG",
  todo: "TO DO",
  "in-progress": "DOING",
  done: "DONE",
};

function parseCliArgs(argv: string[]): {
  email: string | null;
  applyChanges: boolean;
} {
  let email: string | null = null;
  let applyChanges = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg) continue;
    if (arg === "--yes") {
      applyChanges = true;
    } else if (arg.startsWith("--email=")) {
      email = arg.slice("--email=".length).trim() || null;
    } else if (arg === "--email" && argv[i + 1]) {
      email = argv[i + 1]?.trim() || null;
      i += 1;
    } else if (!arg.startsWith("--") && !email) {
      email = arg.trim() || null;
    }
  }

  return { email, applyChanges };
}

async function main() {
  const { email, applyChanges } = parseCliArgs(process.argv.slice(2));
  if (!email) {
    console.error(
      "Email user wajib diisi.\nContoh: npm run db:seed:demo -- nama@email.com [--yes]",
    );
    process.exit(1);
  }

  const { db } = await import("./index");
  const { boards, tasks, user } = await import("./schema");
  const { POSITION_GAP } = await import("@/lib/positions");

  const [owner] = await db
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);

  if (!owner) {
    console.error(
      `User dengan email "${email}" tidak ditemukan. Daftarkan akun dulu sebelum menjalankan seed.`,
    );
    process.exit(1);
  }

  const [existingBoard] = await db
    .select({ id: boards.id, title: boards.title })
    .from(boards)
    .where(eq(boards.ownerId, owner.id))
    .orderBy(asc(boards.createdAt))
    .limit(1);

  let targetBoard = existingBoard;

  const existingTasks = targetBoard
    ? await db
        .select({
          title: tasks.title,
          status: tasks.status,
          position: tasks.position,
        })
        .from(tasks)
        .where(and(eq(tasks.boardId, targetBoard.id), eq(tasks.userId, owner.id)))
    : [];

  const existingTitles = new Set(existingTasks.map((t) => t.title));
  const maxPosByStatus: Record<DemoTaskSeed["status"], number> = {
    backlog: 0,
    todo: 0,
    "in-progress": 0,
    done: 0,
  };

  for (const row of existingTasks) {
    if (row.position > maxPosByStatus[row.status]) {
      maxPosByStatus[row.status] = row.position;
    }
  }

  const toCreate = DEMO_TASKS.filter((item) => !existingTitles.has(item.title));
  const skipped = DEMO_TASKS.filter((item) => existingTitles.has(item.title));

  console.log(
    `${applyChanges ? "[WRITE]" : "[DRY-RUN]"} Target user: ${owner.name} (${owner.email})`,
  );
  console.log(
    `Board: ${targetBoard ? `${targetBoard.title} (${targetBoard.id})` : 'Belum ada (akan dibuat "Papan Utama")'}`,
  );
  console.log(
    `Akan dibuat: ${toCreate.length} kartu | Dilewati (sudah ada): ${skipped.length} kartu\n`,
  );

  for (const item of toCreate) {
    const pic = item.assignee ?? "(belum diisi)";
    const due = item.dueDate ?? "(belum diisi)";
    const innov = item.isInnovation ? " | inovasi utama: ya" : "";
    console.log(
      `+ [${STATUS_LABEL[item.status]}] ${item.title} | PIC: ${pic} | tenggat: ${due}${innov}`,
    );
    console.log(`  ${item.description}`);
  }

  if (skipped.length > 0) {
    console.log("\nDilewati karena judul sudah ada di papan:");
    for (const item of skipped) {
      console.log(`- [${STATUS_LABEL[item.status]}] ${item.title}`);
    }
  }

  if (!applyChanges) {
    console.log(
      `\nDry-run selesai. Tidak ada data yang ditulis ke database.\nJika sudah siap menulis, jalankan:\nnpm run db:seed:demo -- ${owner.email} --yes`,
    );
    return;
  }

  if (!targetBoard) {
    const [createdBoard] = await db
      .insert(boards)
      .values({ ownerId: owner.id, title: "Papan Utama" })
      .returning({ id: boards.id, title: boards.title });
    if (!createdBoard) {
      throw new Error("Gagal membuat papan untuk user.");
    }
    targetBoard = createdBoard;
  }

  if (toCreate.length === 0) {
    console.log("\nTidak ada kartu baru untuk ditambahkan.");
    return;
  }

  const rowsToInsert = toCreate.map((item) => {
    const nextPos = maxPosByStatus[item.status] + POSITION_GAP;
    maxPosByStatus[item.status] = nextPos;
    return {
      boardId: targetBoard.id,
      userId: owner.id,
      title: item.title,
      description: item.description,
      status: item.status,
      priority: item.priority,
      assignee: item.assignee,
      dueDate: item.dueDate ? new Date(item.dueDate) : null,
      isInnovation: item.isInnovation,
      position: nextPos,
    };
  });

  await db.insert(tasks).values(rowsToInsert);
  console.log(
    `\nBerhasil menambahkan ${rowsToInsert.length} kartu ke board "${targetBoard.title}".`,
  );
}

main().catch((err) => {
  console.error("Gagal menjalankan seed demo:", err instanceof Error ? err.message : err);
  process.exit(1);
});
