import "dotenv/config";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

function extractCookies(res: Response): string {
  const setCookies = res.headers.getSetCookie?.() ?? [];
  return setCookies.map((c) => c.split(";")[0]).join("; ");
}

async function signUpUser(name: string, email: string, password: string) {
  const res = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: baseUrl,
    },
    body: JSON.stringify({ name, email, password }),
  });

  if (!res.ok) {
    throw new Error(`Sign up gagal (${res.status}): ${await res.text()}`);
  }
  return extractCookies(res);
}

async function main() {
  const suffix = Date.now();
  const cookieA = await signUpUser(
    "Akun Uji A",
    `user-a-${suffix}@lajur.test`,
    "Password123",
  );
  const cookieB = await signUpUser(
    "Akun Uji B",
    `user-b-${suffix}@lajur.test`,
    "Password123",
  );

  // 1. User A membuat task (meski coba spoof userId di body, server wajib abaikan)
  const createRes = await fetch(`${baseUrl}/api/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieA,
    },
    body: JSON.stringify({
      title: "Rahasia User A",
      description: "Hanya boleh dilihat User A",
      status: "todo",
      priority: "high",
      userId: "spoofed-id",
    }),
  });

  if (createRes.status !== 201) {
    throw new Error(`POST /api/tasks gagal: ${createRes.status} ${await createRes.text()}`);
  }
  const taskA = (await createRes.json()) as { id: string; userId: string };
  console.log("User A membuat task:", taskA.id);

  // 2. User B fetch GET /api/tasks -> tidak boleh ada task milik A
  const listBRes = await fetch(`${baseUrl}/api/tasks`, {
    headers: { Cookie: cookieB },
  });
  const listB = (await listBRes.json()) as Array<{ id: string }>;
  if (listB.some((t) => t.id === taskA.id)) {
    throw new Error("PELANGGARAN ISOLASI: User B bisa melihat task milik User A!");
  }
  console.log("OK: User B tidak melihat task User A.");

  // 3. User B mencoba PATCH task milik A -> wajib 404
  const patchBRes = await fetch(`${baseUrl}/api/tasks/${taskA.id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieB,
    },
    body: JSON.stringify({ title: "Dibajak User B" }),
  });
  if (patchBRes.status !== 404) {
    throw new Error(`PELANGGARAN ISOLASI: PATCH oleh User B mengembalikan ${patchBRes.status}, harusnya 404.`);
  }
  console.log("OK: PATCH task User A oleh User B ditolak dengan 404.");

  // 4. User B mencoba DELETE task milik A -> wajib 404
  const delBRes = await fetch(`${baseUrl}/api/tasks/${taskA.id}`, {
    method: "DELETE",
    headers: { Cookie: cookieB },
  });
  if (delBRes.status !== 404) {
    throw new Error(`PELANGGARAN ISOLASI: DELETE oleh User B mengembalikan ${delBRes.status}, harusnya 404.`);
  }
  console.log("OK: DELETE task User A oleh User B ditolak dengan 404.");

  // 5. Tanpa cookie -> wajib 401
  const unauthRes = await fetch(`${baseUrl}/api/tasks`);
  if (unauthRes.status !== 401) {
    throw new Error(`Request tanpa sesi mengembalikan ${unauthRes.status}, harusnya 401.`);
  }
  console.log("OK: Request tanpa sesi ditolak dengan 401.");

  // 6. User A menghapus task miliknya sendiri -> 200
  const delARes = await fetch(`${baseUrl}/api/tasks/${taskA.id}`, {
    method: "DELETE",
    headers: { Cookie: cookieA },
  });
  if (delARes.status !== 200) {
    throw new Error(`DELETE oleh pemilik gagal: ${delARes.status}`);
  }
  console.log("OK: User A berhasil menghapus task miliknya sendiri (200).");
}

main().catch((err) => {
  console.error("Verifikasi isolasi gagal:", err);
  process.exit(1);
});
