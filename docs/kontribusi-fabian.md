# Kontribusi Fabian Syah Al Ghiffari

Proyek: **Lajur** (Papan Kanban Tim), tugas tim Kanban Produksi, Minggu 4-5 ISC Champion Class.

Catatan jujur: pekerjaan di bawah dikerjakan dengan bantuan AI coding agent. Fabian yang merancang arah, menyusun instruksi, menjalankan setup akun (Neon, OAuth), meninjau hasil, dan mengelola Git. Dokumen ini disusun dari laporan agent per tahap, jadi cocokkan dengan riwayat commit (`git log`) sebelum dipakai sebagai bukti evaluasi.

---

## 1. Ringkasan

| Area | Hasil |
|---|---|
| Database | Pindah dari data in-memory ke PostgreSQL di Neon (region Singapore) dengan Drizzle ORM |
| Auth | Better Auth: email + password, login sosial Google, GitHub, dan Facebook |
| Keamanan | Endpoint `/api/tasks` dan `/api/boards` diisolasi per `userId` dari session |
| Validasi | Zod end-to-end: satu skema bersama untuk client dan server, validasi env, validasi response |
| Form | React Hook Form + zodResolver, error per field dalam Bahasa Indonesia, tombol Reset |
| Ketahanan UI | `loading.tsx` (skeleton) dan `error.tsx` + `global-error.tsx` |
| Halaman login | Desain split dengan kartu kanban animatif, dibuat orisinal dan tidak memakai template mentah |
| Kolaborasi | Branch fitur terpisah, commit bertahap, panduan setup untuk tim |

## 2. Branch dan commit

Urutan stack branch (bercabang dari `main`):

| Branch | Isi | Commit |
|---|---|---|
| `feat/fabian-kanban-produksi` | Neon + Drizzle, skema Zod, proteksi Hono, React Hook Form, skeleton dan error boundary | `118bc80`, `d32c00a`, `634e743`, `f5793a5`, `49fd936` |
| `feat/fabian-neon-setup` | Konfigurasi Neon (`neon.ts`), pemetaan variabel env, perbaikan preview blur SSR halaman auth | `5e4972d`, `c667733` |
| `feat/fabian-oauth-social` | Login Google, GitHub, Facebook, account linking aman, dokumentasi OAuth | `0cb21ab` |
| `docs/fabian-kontribusi` | Dokumen ringkasan kontribusi (`docs/kontribusi-fabian.md`, bercabang langsung dari `main`) | *(branch dokumentasi ini)* |

Semua commit dibuat dan dipush ke branch fitur masing-masing, tanpa menyentuh `main`, dan tanpa file `.env` atau secret.

## 3. Detail pekerjaan

### 3.1 Database dan migrasi (Neon + Drizzle)
- `src/db/index.ts`: koneksi memakai `@neondatabase/serverless` dengan `drizzle-orm/neon-http` dan connection string **pooled** (`DATABASE_URL`).
- `drizzle.config.ts`: memakai connection string **direct** (`DIRECT_URL`, fallback ke `DATABASE_URL`) untuk migrasi Drizzle Kit.
- `src/db/schema.ts`: tabel `boards`, `tasks` (termasuk `position`, `due_date`, `user_id`), serta tabel Better Auth (`user`, `session`, `account`, `verification`), lengkap dengan index.
- `src/db/seed.ts`: seed data contoh untuk development.
- Konfigurasi Neon (`.neon` & `neon.ts`): project ID `quiet-rain-74514336` (nama tampilan di console perlu dicek di dashboard Neon), branch `production`, hanya service Postgres. Better Auth milik Neon sengaja tidak diaktifkan karena auth sudah dijalankan di kode sendiri.

### 3.2 Validasi environment
- `src/env.ts` dan `src/instrumentation.ts`: variabel server dan client dipisah, divalidasi Zod saat startup. Aplikasi gagal start dengan pesan jelas jika variabel wajib (`DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`) kosong atau tidak valid.
- Variabel OAuth divalidasi sebagai **pasangan** (ID + secret) dan gagal start jika hanya salah satu yang diisi; provider aktif hanya jika keduanya terisi. Variabel Upstash Redis bersifat opsional.

### 3.3 Skema Zod tunggal
- Folder `src/schemas/` (`common`, `auth`, `task`, `board`): satu sumber kebenaran untuk client dan server, diturunkan dari skema Drizzle (`drizzle-zod`).
- Tipe TypeScript diambil lewat `z.infer`, duplikasi lama di `src/lib/validations/` dihapus.
- Skema response menyaring field sensitif sebelum dikirim ke client.
- Format error seragam: `{ error, code, fieldErrors }`.
- `aiBreakdownSchema` (maksimal 10 item) sudah disiapkan untuk fitur AI Task Breakdown berikutnya.

### 3.4 Proteksi Hono dan isolasi per pemilik
- `src/server/middleware/auth.ts`: middleware yang membaca session Better Auth, balas 401 jika tidak ada sesi.
- `src/server/routes/tasks.ts` dan `boards.ts`: `zValidator` pada query, param, dan body. Semua query dan mutasi difilter dengan `userId` dari session. Task milik user lain dibalas 404.
- `scripts/verify-isolation.ts` (`npm run verify:isolation`): uji otomatis dua akun. User B tidak bisa melihat, mengubah, atau menghapus task User A, dan request tanpa sesi ditolak 401.

### 3.5 Form dan ketahanan UI
- Form login, register, tambah task, dan edit task memakai React Hook Form dengan `zodResolver` (mode `onTouched`), pesan error per field berbahasa Indonesia, tombol **Reset**, dan state idle / loading / sukses / error.
- `src/store/useKanbanStore.ts`: menangani error 401, 400, 500, dan jaringan tanpa layar putih, disertai tombol "Coba lagi" di `src/app/components/board/board.tsx`.
- `src/app/board/loading.tsx` dan `src/app/profile/loading.tsx`: skeleton berbentuk kolom dan kartu pada `/board` dan `/profile`.
- `src/app/board/error.tsx`, `src/app/profile/error.tsx`, `src/app/error.tsx` (memanggil `reset()` + `router.refresh()`), serta `src/app/global-error.tsx` (memanggil `reset()`): error boundary dengan tombol "Coba lagi".

### 3.6 Login sosial (Google, GitHub, Facebook)
- Tombol "Lanjut dengan ..." tampil hanya untuk provider yang aktif, dengan state loading dan error per tombol.
- Account linking dikonfigurasi hati-hati: penautan otomatis hanya jika email lokal sudah terverifikasi, dan Facebook tidak dipercaya otomatis karena tidak mengirim status verifikasi email.
- Error ditangani dalam Bahasa Indonesia: izin dibatalkan, email tidak dikembalikan provider, akun belum tertaut, email sudah dipakai.
- `docs/oauth.md`: panduan setup tiap provider untuk anggota tim, berikut callback URL lokal dan produksi.

### 3.7 Dokumentasi tim
- `README.md`: cara setup `.env.local`, mengambil connection string Neon (pooled dan direct), migrasi, seed, dan verifikasi.
- `.env.example` diperbarui.

## 4. Pemetaan ke indikator lulus Minggu 6

| Indikator | Status | Bukti |
|---|---|---|
| Persistensi: data bertahan di Neon | Selesai | Task tetap ada setelah server di-restart (hasil uji agent) |
| Isolasi: data terpisah antar akun | Selesai | `npm run verify:isolation` lolos pada Neon (hasil uji agent) |
| Validasi: pesan galat Zod muncul rapi | Selesai | React Hook Form `onTouched`, error per field |
| Pemulihan: tombol reset berfungsi | Selesai | Tombol Reset pada form, "Coba lagi" pada error boundary |
| Ketahanan UI: skeleton dan error boundary | Selesai | `loading.tsx`, `error.tsx`, `global-error.tsx` |
| Kolaborasi Git bersih | Sebagian | Branch dan commit rapi. Kontribusi seluruh anggota tim perlu dibuktikan lewat commit masing-masing |
| `npm run build` sukses | Perlu dicek ulang | Dilaporkan lolos oleh agent, jalankan ulang sebelum evaluasi |

## 5. Cara memverifikasi sendiri

```powershell
git log --format="%h | %an <%ae> | %s" --all
npm run lint
npm run typecheck
npm run build
npm run verify:isolation
```

Uji manual:
1. Daftar dua akun di browser berbeda, buat task di akun A, pastikan akun B tidak melihatnya.
2. Matikan dan nyalakan server, pastikan task masih ada.
3. Matikan jaringan atau server API, pastikan muncul pesan error dan tombol "Coba lagi", bukan layar putih.

## 6. Belum selesai atau perlu dicek

- [ ] Login Google, GitHub, dan Facebook belum diuji dengan key asli (menunggu pembuatan app OAuth di console masing-masing)
- [ ] Rate limit endpoint auth (Upstash) belum terkonfirmasi aktif
- [ ] Drag-and-drop dengan `position` belum terkonfirmasi selesai
- [ ] Fitur AI Task Breakdown (skemanya sudah siap, endpoint belum dibuat)
- [ ] Due date dengan badge "terlambat" dan dashboard progress
- [ ] Buka Pull Request ke `main` untuk direview tim (branch fitur sudah dipush ke GitHub)
- [ ] Data tes di branch `production` Neon dibersihkan sebelum demo, dan dibuat branch dev terpisah untuk tiap anggota
- [ ] Nama final aplikasi (saat ini tampil sebagai "Lajur")
