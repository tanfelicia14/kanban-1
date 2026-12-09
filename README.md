# Deftly - Kanban Board

Aplikasi papan Kanban dengan Next.js App Router, Hono, Better Auth, Drizzle ORM (Neon PostgreSQL), Zustand, React Hook Form, dan validasi Zod end-to-end.

## Persiapan Tim (Setup Lokal)

### 1. Install dependensi
```bash
npm install
```

### 2. Siapkan Environment Variables
Salin `.env.example` menjadi `.env.local` lalu isi nilainya:
```bash
cp .env.example .env.local
```

Variabel wajib:
- `DATABASE_URL`: Connection string **pooled** (`-pooler`) dari dashboard Neon (untuk query aplikasi).
- `DIRECT_URL`: Connection string **direct** (tanpa `-pooler`) dari dashboard Neon (untuk migrasi Drizzle Kit).
- `BETTER_AUTH_SECRET`: String acak minimal 32 karakter (`openssl rand -base64 32`).
- `BETTER_AUTH_URL` & `NEXT_PUBLIC_APP_URL`: `http://localhost:3000` saat development.

Variabel opsional (fitur tambahan):
- `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`: Rate limiting login/register via Upstash Redis (jika kosong saat dev, otomatis memakai fallback in-memory).
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`, `FACEBOOK_CLIENT_ID` / `FACEBOOK_CLIENT_SECRET`: Wajib diisi berpasangan (ID dan Secret) jika ingin mengaktifkan provider terkait. Lihat panduan lengkap setup console tiap provider di [docs/oauth.md](docs/oauth.md).

> Aplikasi memvalidasi `.env` saat startup melalui `src/env.ts` (`src/instrumentation.ts`) dan akan berhenti dengan pesan error jelas jika variabel wajib belum terisi.

### 3. Push / Migrasi Schema ke Neon
```bash
# Jalankan migrasi SQL dari folder drizzle/
npm run db:migrate

# Atau langsung sinkronkan schema saat development:
npm run db:push
```

Opsional (isi data contoh development):
```bash
npm run db:seed
```

### 4. Jalankan Aplikasi
```bash
npm run dev
```
Buka [http://localhost:3000](http://localhost:3000).

## Verifikasi & Kualitas Kode

```bash
npm run lint
npm run typecheck
npm run build

# Uji isolasi data antar dua akun berbeda (saat dev server & Neon aktif):
npm run verify:isolation
```
