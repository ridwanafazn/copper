# Rekap pemakaian bahan

Menghitung pemakaian bahan per mesin tiap minggu (Senin sampai Minggu) dari file CSV bon. Hasilnya bisa dilihat di halaman web atau dikeluarkan sebagai `output.csv`.

## Yang dibutuhkan

Node.js 24 atau lebih baru (diuji dengan 24.20.0). Cek dengan `node --version`.

SQLite tidak perlu dipasang, sudah bawaan Node.

## Menjalankan dari clone baru

### 1. Clone dan pasang

```sh
git clone https://github.com/ridwanafazn/copper.git
cd copper
npm install
```

### 2. Jalankan test

```sh
npm test
```

### 3. Buat laporan

```sh
npm run laporan -- pemakaian_bahan.csv output.csv
```

Isi `output.csv`:

```csv
minggu_mulai,mesin,pemakaian_ton
2026-11-02,M1,28.731
2026-11-02,M2,16.164
...
```

Perintah ini membaca file CSV langsung dan tidak memakai database, jadi bisa dipakai untuk file lain dengan kolom yang sama. Kalau ada baris yang tidak terbaca, laporan tetap dibuat dan nomor barisnya disebut di terminal.

### 4. Buka halaman web

```sh
npm run dev
```

Buka http://localhost:5173. Di clone baru databasenya masih kosong, jadi klik **Pilih file CSV** dan pilih `pemakaian_bahan.csv`. Upload berikutnya menggantikan data yang sudah ada.

Kalau lebih suka mengisi database dari terminal:

```sh
npm run import -- pemakaian_bahan.csv
```

Kalau port 5173 sedang dipakai program lain, jalankan dengan port lain. PowerShell: `$env:PORT=5174; npm run dev`. macOS atau Linux: `PORT=5174 npm run dev`.

## Aturan hitung

- Bon sebelum jam 07.00 dihitung ke hari sebelumnya (shift 3).
- `RETUR` mengurangi pemakaian.
- Bon yang keterangannya bertuliskan `TRIAL` tidak dihitung.
- Bon yang sama persis dihitung satu kali. Kalau nomornya sama tapi isinya beda, hanya yang pertama dihitung dan sisanya ditampilkan untuk dicek. Nomor bon tidak membedakan huruf besar kecil, dan bon `TRIAL` tidak ikut dalam pengecekan nomor.
- Jumlah yang memakai titik dibaca sebagai ton (`0.764`), yang tanpa titik sebagai kg (`961`).
- Mesin diurutkan sebagai teks, jadi `M10` muncul sebelum `M2`.
- Filter bulan di halaman web memasukkan satu minggu utuh ke bulan hari Seninnya: minggu 30 November sampai 6 Desember ikut November. `output.csv` tidak terpengaruh filter ini.

Alasan aturan-aturan ini ada di [CATATAN.md](CATATAN.md).

## Isi proyek

| Folder | Isinya |
|---|---|
| `src/core` | Membaca CSV, aturan hitung, SQLite |
| `src/cli` | `npm run laporan` dan `npm run import` |
| `src/server` | API Express, sekaligus menjalankan Vite |
| `src/web` | Halaman React |
| `test` | Test, memakai `node:test` |
