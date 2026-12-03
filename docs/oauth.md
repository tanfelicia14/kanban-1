# Panduan Setup OAuth Login Sosial (Google, GitHub, Facebook)

Panduan ini disusun agar setiap anggota tim bisa menjalankan login sosial secara lokal memakai aplikasi OAuth development dan branch database Neon miliknya sendiri.

> **Catatan tampilan UI provider:** Nama menu, tab, atau tombol di Google Cloud Console, GitHub Settings, dan Meta for Developers dapat berubah sewaktu-waktu. Cocokkan langkah di bawah dengan tampilan dashboard terbaru masing-masing provider.

---

## Ringkasan Callback URL Lokal

Better Auth di-mount di `/api/auth/*`, sehingga callback URL default di lingkungan lokal (`http://localhost:3000`) adalah:

- **Google**: `http://localhost:3000/api/auth/callback/google`
- **GitHub**: `http://localhost:3000/api/auth/callback/github`
- **Facebook**: `http://localhost:3000/api/auth/callback/facebook`

> **Penting:** Untuk mengaktifkan suatu provider, **keduanya** (`*_CLIENT_ID` dan `*_CLIENT_SECRET`) wajib diisi di `.env.local`. Jika hanya salah satu yang diisi, aplikasi akan gagal menyala saat startup dengan pesan validasi dari `src/env.ts`. Jika keduanya dikosongkan, provider tersebut nonaktif dan tombolnya tidak ditampilkan di UI, sementara login email tetap berjalan normal.

---

## 1. Setup Google OAuth (Google Cloud Console)

1. Buka [Google Cloud Console](https://console.cloud.google.com/apis/credentials) dan pilih atau buat project dev milikmu.
2. Masuk ke menu **OAuth consent screen** (atau **Google Auth Platform -> Branding / Audience**):
   - Pilih tipe user **External**.
   - Isi nama aplikasi (mis. `Lajur Dev`), email dukungan, dan email kontak developer.
   - Pastikan status publikasi berada di **Testing**, lalu buka bagian **Test users** dan **tambahkan email Google yang akan dipakai untuk mengetes login**.
3. Masuk ke menu **Credentials -> Create Credentials -> OAuth client ID** (atau **Clients -> Create Client**):
   - Pilih Application type: **Web application**.
   - Isi **Authorized JavaScript origins**:
     ```text
     http://localhost:3000
     ```
   - Isi **Authorized redirect URIs**:
     ```text
     http://localhost:3000/api/auth/callback/google
     ```
4. Salin **Client ID** dan **Client Secret** ke `.env.local`:
   ```env
   GOOGLE_CLIENT_ID="isi-client-id-google-kamu"
   GOOGLE_CLIENT_SECRET="isi-client-secret-google-kamu"
   ```

---

## 2. Setup GitHub OAuth (GitHub Developer Settings)

1. Buka GitHub -> **Settings -> Developer settings -> OAuth Apps** ([github.com/settings/developers](https://github.com/settings/developers)).
2. Klik **New OAuth App** dan isi:
   - **Application name**: `Lajur Dev`
   - **Homepage URL**: `http://localhost:3000`
   - **Authorization callback URL**:
     ```text
     http://localhost:3000/api/auth/callback/github
     ```
3. Setelah tersimpan, salin **Client ID** lalu klik **Generate a new client secret** untuk mendapatkan **Client Secret**.
4. Masukkan ke `.env.local`:
   ```env
   GITHUB_CLIENT_ID="isi-client-id-github-kamu"
   GITHUB_CLIENT_SECRET="isi-client-secret-github-kamu"
   ```
5. Pastikan email utama di akun GitHub yang dipakai untuk uji coba tersedia (scope default di server meminta `read:user` dan `user:email`).

---

## 3. Setup Facebook Login (Meta for Developers)

1. Buka [Meta for Developers](https://developers.facebook.com/apps) -> **Create App**.
2. Pilih use case **Authenticate and request data from users with Facebook Login** (atau tipe app yang menyediakan produk Facebook Login).
3. Tambahkan produk **Facebook Login**, lalu buka **Facebook Login -> Settings**:
   - Aktifkan **Client OAuth Login** dan **Web OAuth Login**.
   - Isi **Valid OAuth Redirect URIs**:
     ```text
     http://localhost:3000/api/auth/callback/facebook
     ```
   - Simpan perubahan.
4. Buka **App Settings -> Basic**, lalu salin **App ID** dan **App Secret** ke `.env.local`:
   ```env
   FACEBOOK_CLIENT_ID="isi-app-id-facebook-kamu"
   FACEBOOK_CLIENT_SECRET="isi-app-secret-facebook-kamu"
   ```
5. Selama aplikasi masih dalam **Development Mode**, login hanya bisa dilakukan oleh akun yang terdaftar:
   - Buka **App Roles -> Roles** lalu tambahkan akun Facebook milikmu/rekan sebagai **Developer** atau **Tester** (penerima harus menerima undangan di dashboard Meta mereka), **atau**
   - Buka **App Roles -> Test Users -> Create Test Users** dan login menggunakan akun test user tersebut.
6. **Catatan khusus email Facebook:**
   - Server meminta scope `email` dan `public_profile`.
   - Jika pengguna Facebook mendaftar hanya dengan nomor telepon, mencabut izin email, atau emailnya tidak dikembalikan oleh Meta, Lajur akan menolak login tersebut dengan pesan error jelas dan **tidak** membuat akun tanpa email secara diam-diam.

---

## 4. Catatan Keamanan Account Linking

- Better Auth dikonfigurasi dengan `requireLocalEmailVerified: true` dan `allowDifferentEmails: false` di `src/lib/auth.ts`.
- Email yang sama dari provider berbeda **hanya** tertaut otomatis jika akun lokal dan provider sama-sama mengonfirmasi verifikasi email (seperti Google dan GitHub).
- Facebook Graph API tidak menyediakan flag `email_verified`, sehingga Facebook **tidak** dimasukkan ke `trustedProviders` agar tidak membuka celah pengambilalihan akun (*account takeover*). Jika email yang sama sudah terdaftar di akun lain, user akan melihat pesan yang meminta masuk melalui metode sebelumnya terlebih dahulu.

---

## 5. Catatan Produksi (Deploy)

1. Tambahkan callback URL domain produksi di console Google, GitHub, dan Meta:
   - `https://domain-kamu.com/api/auth/callback/google`
   - `https://domain-kamu.com/api/auth/callback/github`
   - `https://domain-kamu.com/api/auth/callback/facebook`
2. Perbarui `BETTER_AUTH_URL` dan `NEXT_PUBLIC_APP_URL` di environment produksi agar cocok dengan domain `https://...` (cookie `secure` aktif otomatis saat `NODE_ENV=production`).
3. **Khusus Facebook**: sebelum dipakai publik di luar developer/tester, lengkapi **Privacy Policy URL**, **User Data Deletion URL**, ajukan **App Review** untuk izin `email` & `public_profile`, lalu alihkan status app dari **Development** ke **Live**.

---

## 6. Aturan Kolaborasi Tim

- **Jangan pernah commit `.env.local` atau `.env.local.backup`** ke Git.
- **Jangan bagikan `*_CLIENT_SECRET`, `BETTER_AUTH_SECRET`, atau `DATABASE_URL` lewat chat grup.** Setiap anggota tim membuat kredensial OAuth dev masing-masing.
- **Gunakan branch Neon dev sendiri** untuk pengembangan lokal agar data uji coba tidak bercampur dengan `production`:
  ```bash
  neon checkout dev-namakamu --create
  ```
