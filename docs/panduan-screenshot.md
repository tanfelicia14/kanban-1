# Panduan Screenshot Perjalanan Kanban (Slide 07)

1. Jalankan versi produksi agar tidak ada badge dev Next.js (`1 Issues`):
   `npm run build` lalu `npm run start`, lalu buka `http://localhost:3000/board`.
2. Pakai ukuran jendela browser yang sama di semua gambar (1440x900, zoom 100%).
3. Ambil tiga gambar secara berurutan dan simpan ke folder `docs/bukti/`:
   - `docs/bukti/minggu-lalu.png`: screenshot asli papan awal dari minggu lalu.
     **PENTING:** gambar ini harus berasal dari dokumentasi asli board awal,
     JANGAN dibuat ulang lewat skrip seed.
   - `docs/bukti/minggu-ini.png`: screenshot papan Deftly 4 kolom (Backlog, To Do,
     Doing, Done) dengan kartu proyek tim setelah fitur selesai.
   - `docs/bukti/kartu-inovasi.png`: screenshot kartu inovasi utama
     (`Pecah tugas dengan AI`) atau tampilan modal pratinjau AI saat demo.
