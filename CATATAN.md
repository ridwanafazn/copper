# Catatan

Semua angka di sini dari `pemakaian_bahan.csv`: 483 baris, 466 bon dihitung, total 456,676 ton.

## 1. Lima pertanyaan untuk Pak Dedi

Urut dari yang paling berisiko kalau jawaban saya salah.

### "Pak, bahan yang diambil waktu ganti dies ikut dihitung?"

- **Dugaan jawaban:** Iya.
- **Dasar:** Di pesan Bapak, yang tidak boleh dihitung cuma TRIAL. Ada 22 bon berketerangan `ganti dies` yang sekarang ikut dihitung.
- **Kalau salah:** Total kelebihan 25,385 ton (5,6%). Saya tambahkan `ganti dies` di aturan pengecualian (`rekap.ts`), lalu 22 bon itu pindah ke daftar "tidak dihitung". Ini yang paling berisiko: selisihnya besar dan datanya tidak bisa membuktikan jawabannya.

### "Pak, mesin 3 tanggal 16 sampai 22 November naik jauh. Memang lagi banyak, atau timbangannya bermasalah?"

- **Dugaan jawaban:** Memang lagi banyak.
- **Dasar:** Semua bon ambil minggu itu naik (1,310 sampai 1,888 ton, rata-rata 1,588; minggu lain rata-rata 1,098), lalu minggu depannya normal lagi. Salah ketik biasanya cuma kena satu-dua bon.
- **Kalau salah:** Mesin 3 minggu itu kelebihan sekitar 12,7 ton. Aturannya tidak berubah, tapi bonnya harus dikoreksi di file lalu diunggah ulang.

### "Pak, ada 9 bon yang tercatat dua kali, sama persis. Dihitung sekali aja?"

- **Dugaan jawaban:** Iya.
- **Dasar:** Nomor, tanggal, jam, mesin, jenis, dan jumlahnya sama. Dua pengambilan sungguhan mestinya punya dua nomor bon, dan nomor bon di file ini urut tanpa bolong.
- **Kalau salah:** Total kurang 7,850 ton. Aturan bon dobel di `rekap.ts` dihapus. Tidak perlu unggah ulang, karena bon dobelnya tetap tersimpan.

### "Pak, jam di bon itu jam bahannya diambil, atau jam admin ngetik?"

- **Dugaan jawaban:** Jam bahannya diambil.
- **Dasar:** Jamnya menyebar sehari semalam, termasuk dini hari.
- **Kalau salah:** Aturan shift 3 tidak bisa dipercaya untuk bon di sekitar jam 07.00. Ada 3 bon hari Senin yang jaraknya kurang dari setengah jam dari batas itu dan bisa pindah minggu, misalnya BK-0412 (Senin 2 November 07.07, 1,235 ton). File-nya perlu kolom jam ambil.

### "Pak, angka di mesin 4 itu dalam kilo ya?"

- **Dugaan jawaban:** Iya.
- **Dasar:** Semua 95 baris mesin 4 ditulis bulat (`961`, `733`), semua baris mesin lain pakai titik (`1.235`). Kalau dibaca kilo, satu pengambilan mesin 4 itu 0,676 sampai 1,007 ton, sekelas dengan mesin lain.
- **Kalau salah:** Angka mesin 4 meleset sampai seribu kali lipat. Yang diubah aturan satuan di `csv.ts`, lalu file diunggah ulang.

## 2. Prompt yang paling menentukan

### Menyusun rencana

```text
berarti 

1. db sqlite yang dikenal memiliki 5 tipe data saja?
2. membuat script di package json
3. gunakan dependencies terbaik untuk konsumsi csv
4. readme .md panduan clone, npm install, npm run dev dan npm untuk laporan?
5. 5 pertanyaan tentang apa ya? saya juga sebarnya belum cukup paham, dari csv itu, dan permintaan dari keluhan supervisor, apa dulu yang perlu diperjelas untuk memenuhi pov mereka? di perusahaan produksi
6. mungkin sekarang gini dulu, apa rencana anda untuk bisa melalui intruksi ini baik untuk pov supervisor (palsu) dan pov technical home test
7. mohon juga dicatat perihal perubahan kode yang diminta ketika demo, namun tidak dicommit ke repo
8. sebaiknya susun rencana di folder / docs dan membuat beberapa .md yang berguna agar sdlc kita tidak berantakan, sebelum mulai, mohon ajukan cukup banyak pertanyaan agar memperjelas dan mengungkap preferensi saya atau mengarahkan preferensi saya ke keputusan terbaik anda
```

- **Tujuan:** Membuat AI bertanya dulu sebelum menulis kode, supaya keputusannya saya yang ambil.
- **Dipakai:** Urutan kerja bertahap dan daftar kandidat pertanyaan untuk Pak Dedi.
- **Ditolak:** AI menyarankan Hono untuk backend. Saya pakai Express, karena itu yang biasa saya pakai dan bisa saya jelaskan.

### Mulai membangun

```text
oke mungkin kedepannya

1. filter bulan (perlu gak sih?)
2. rapikan ui agar tidak menggunakan + + data, tetapi blok dengan rasio lebar make sense
3. ada filter alasan bon tidak terhitung, dan pagination


konfirmasi keputusan

1. ui -> app aletheia
2. sepakat
3. sepakat
4. sepakat
5. sepakat, jangan lupa git ignore pdf dan lainnya yang perlu


informasikan ada berapa milestone dan setiap milestone ada berapa fase? kalo bisa standarisasi dulu dengan nama f as feature misal f1.0 f1.1 f2.1, mulai tahap 1 dan report hasil serta penjelasan
```

- **Tujuan:** Memecah pekerjaan jadi fase kecil yang bisa saya periksa satu per satu.
- **Dipakai:** Pembagian 5 milestone, dan saran untuk tidak membuat filter bulan.
- **Diubah:** Aturan TRIAL dari AI. Usul awalnya "keterangan mengandung TRIAL" akan ikut membuang `INDUSTRIAL`, dan versi kode pertamanya meloloskan `TRIAL2` padahal semua test hijau.

### Menguji keputusan sebelum membuat halaman web

```text
1. sebenarnya apa urgensi script cli untuk import dan laporan? bukankah ini ribet? jalanin cli
2. terus juga emang harus ya menyimpan bon dobel? apa alasan tidak dihilangkan
3. kenapa import menghapus data lama? ga tambahin aja
4. btw kenapa saya seperti tidak melihat 

npm create vite@latest my-react-ts -- --template react-ts
cd my-react-ts
npm install
npm run dev

ya, lanjutkan
```

- **Tujuan:** Memastikan saya paham alasan rancangannya sebelum lanjut ke halaman web.
- **Dipakai:** Bon dobel tetap disimpan (rancangan awal AI menjadikan nomor bon PRIMARY KEY, yang akan membuangnya). Upload tetap mengganti data lama: kalau ditambahkan, bon salah ketik yang sudah diperbaiki akan kalah oleh versi salahnya yang masuk duluan.
- **Diubah:** Perintah `npm create vite` yang saya tempel tidak dipakai, karena membuat proyek kedua. Vite dipasang di proyek yang sama.

## 3. Hal janggal di data

| Yang janggal | Cara saya menanganinya |
|---|---|
| Mesin 4 dicatat dalam kilo, mesin lain dalam ton | Ada titik dibaca ton, tanpa titik dibaca kilo. Semua dijumlah dalam kilo bulat |
| 9 bon tercatat dua kali, sama persis (7,850 ton) | Dihitung sekali, dan tetap ditampilkan di daftar "tidak dihitung" |
| 8 bon TRIAL (9,095 ton), ditulis `TRIAL` dan `TRIAL dies baru` | Tidak dihitung. Dicocokkan sebagai kata, jadi `TRIAL2` ikut terbuang dan `INDUSTRIAL` tidak |
| Ada retur tanpa keterangan tepat setelah trial di mesin yang sama: BK-0578 (160 kg) dan BK-0777 (71 kg) | Tetap mengurangi pemakaian, karena tidak bertulisan TRIAL. Kalau ternyata sisa trial, total naik 0,231 ton |
| File sampai Senin 30 November, tapi tidak ada rekap minggu 30 November | Datanya lengkap. Keenam bon tanggal itu tercatat sebelum jam 07.00, jadi masuk minggu 23 sampai 29 November |
| Dua bon tertulis `1.000` (BK-0435, BK-0484) | Terbaca benar sebagai 1 ton. Tapi kalau file dibuka lalu disimpan ulang di Excel, tulisannya jadi `1` dan terbaca 1 kg. Belum saya tangani, jadi file harus diunggah apa adanya |

Satu asumsi lagi: soal tidak bilang cara mengurutkan mesin. Saya pakai urutan teks seperti `sort()`, jadi `M10` muncul sebelum `M2`.

## 4. Yang sengaja tidak saya bangun

- **Filter bulan.** Satu file isinya empat minggu, dan minggu seperti 30 November sampai 6 Desember milik dua bulan sekaligus. "Rekap November" butuh aturan baru yang tidak diminta.
- **Login dan deployment.** Soal bilang tidak perlu.
- **Kolom satuan.** Aturan titik sudah cukup untuk file ini. Baru perlu kalau ada yang menulis `2` dengan maksud 2 ton.
- **Tanggal berlaku untuk aturan shift.** Sekarang, kalau batas shift diubah, minggu lama ikut dihitung ulang. Caranya supaya tidak ikut berubah saya jelaskan di video 4, sesuai permintaan soal.
- **Tanda "minggu belum selesai".** Berguna kalau rekap dibuka di tengah minggu. Data ini pas empat minggu penuh.
