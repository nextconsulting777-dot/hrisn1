# Next One — Tampilan (GitHub Pages)

**FRONTEND.** Folder ini hanya berisi tampilan (HTML/CSS/JS). Data, logika, Sheet, dan Drive ada di folder **1-BACKEND-GoogleDrive** (Google Apps Script).

## Langkah
1. Di Apps Script: **Deploy → New deployment → Web app** (Execute as: *Me*, Who has access: *Anyone*). Salin URL berakhiran `/exec`.
   Setiap kali mengubah file `.gs`, buat **New version** pada deployment yang sama agar URL tidak berubah.
2. Edit `config.js`, ganti `GANTI_DENGAN_DEPLOYMENT_ID` dengan URL `/exec` tadi.
3. Buat repo GitHub, unggah seluruh isi folder ini (termasuk `.nojekyll`). Folder `src/` dan `build.sh` boleh ikut diunggah (untuk mengedit), tetapi yang dijalankan browser adalah `app.js` dan `style.css`.
4. Repo → **Settings → Pages** → Source: *Deploy from a branch* → `main` / `(root)`.
5. Buka `https://USERNAME.github.io/NAMA-REPO/`.

## Catatan
- URL `/exec` bukan rahasia berbahaya: keamanan tetap dijaga login NIK + sandi dan pengecekan peran di server.
- Jika memakai Login Google (Client ID), tambahkan `https://USERNAME.github.io` ke *Authorized JavaScript origins*.
- Mengubah tampilan: edit `style.css` atau `src/js/*.js`, jalankan `bash build.sh`, lalu commit (tidak perlu deploy ulang Apps Script).
- Mengubah data/logika: edit `.gs` di Apps Script, lalu New version.

## Pasang sebagai aplikasi (PWA)
- **Android (Chrome)**: menu ⋮ → *Instal aplikasi* / *Tambahkan ke layar utama*.
- **iPhone (Safari)**: tombol Bagikan → *Tambah ke Layar Utama*.
- **Desktop (Chrome/Edge)**: ikon pasang di kanan kolom alamat, atau menu → *Instal Next One*.
- Setelah mengubah file tampilan, naikkan `VER` di `sw.js` (mis. `nextone-v2`) agar perangkat mengambil versi baru.
- Kamera dan GPS untuk absen butuh HTTPS; GitHub Pages sudah HTTPS.

## Gambar login dan header
- `art-login.jpg` dan `art-head.jpg` adalah gambar bawaan; unggah keduanya ke repo.
- Ganti atau hapus lewat **Pengaturan → Gambar** (Super Admin), tidak perlu mengubah berkas di GitHub.

## Logo
- `logo-upload.png` (transparan): unggah lewat menu **Pengaturan → Logo & Tampilan** di aplikasi supaya tampil di halaman masuk, menu, serta kop PDF slip gaji dan SP.
- Ikon aplikasi (N1) ada di folder `icons/`, favicon di `favicon.png`.

## Kecepatan
- `app.js` = gabungan semua JS yang diperkecil (sekitar 109 KB setelah di-gzip oleh GitHub). `style.css` sudah diperkecil.
- Kunjungan pertama: `app.js` diunduh paralel dengan permintaan ke Apps Script. Kunjungan berikutnya: aplikasi langsung mulai dari cache (pengaturan server disegarkan diam-diam).
- Font dimuat tanpa memblokir tampilan, dan koneksi ke Google dibuka lebih awal (`preconnect`).

## Mengubah tampilan (setelah ini)
1. Edit file di `src/js/*.js` atau `src/style.css`.
2. Jalankan `bash build.sh` (butuh Node.js) untuk membuat ulang `app.js` dan `style.css`.
3. Naikkan nomor `?v=` di `index.html` (3 tempat) dan `sw.js`, serta `VER` di `sw.js`. Lalu commit semuanya.
