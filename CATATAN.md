# Catatan

Semua angka dari `pemakaian_bahan.csv`: 483 baris, 466 bon dihitung, total 456,676 ton.

## 1. Lima pertanyaan untuk Pak Dedi

Urut dari yang paling berisiko, dengan menimbang dua hal: seberapa besar salahnya, dan seberapa mungkin dugaan saya keliru.

**1. "Pak, bahan yang diambil waktu ganti dies ikut dihitung?"** Dugaan saya: iya.
- Dasar: pesan Bapak cuma mengecualikan TRIAL. Ada 22 bon `ganti dies`.
- Kalau salah: total kelebihan 25,385 ton (5,6%), dan `ganti dies` masuk aturan pengecualian di `rekap.ts`. Paling berisiko, karena besar dan datanya tidak bisa membuktikan jawabannya.

**2. "Pak, mesin 3 tanggal 16 sampai 22 November naik jauh. Memang lagi banyak, atau timbangannya bermasalah?"** Dugaan saya: memang lagi banyak.
- Dasar: semua bon minggu itu naik (rata-rata 1,588 ton, minggu lain 1,098), lalu normal lagi. Salah ketik biasanya cuma kena satu-dua bon.
- Kalau salah: mesin 3 minggu itu kelebihan sekitar 12,7 ton. Bonnya dikoreksi di file, lalu diunggah ulang.

**3. "Pak, ada 9 bon yang tercatat dua kali, sama persis. Dihitung sekali aja?"** Dugaan saya: iya.
- Dasar: nomor, jam, mesin, dan jumlahnya sama. Dua pengambilan sungguhan mestinya punya dua nomor bon.
- Kalau salah: total kurang 7,850 ton. Aturan bon dobel di `rekap.ts` dihapus, tanpa unggah ulang karena bonnya tetap tersimpan.

**4. "Pak, jam di bon itu jam bahannya diambil, atau jam admin ngetik?"** Dugaan saya: jam diambil.
- Dasar: jamnya menyebar sehari semalam, termasuk dini hari.
- Kalau salah: aturan shift 3 tidak bisa dipercaya di sekitar jam 07.00, dan file perlu kolom jam ambil. Ada 3 bon hari Senin yang jaraknya kurang dari setengah jam dari batas itu dan bisa pindah minggu, misalnya BK-0412 (07.07, 1,235 ton).

**5. "Pak, angka di mesin 4 itu dalam kilo ya?"** Dugaan saya: iya.
- Dasar: semua 95 barisnya bulat (`961`), mesin lain pakai titik (`1.235`). Dibaca kilo, angkanya sekelas mesin lain.
- Kalau salah: mesin 4 meleset seribu kali lipat, dan aturan satuan di `csv.ts` diubah. Dampaknya paling besar, tapi saya taruh terakhir karena tidak ada satu baris pun yang formatnya tercampur.

## 2. Prompt yang paling menentukan

**Memahami soal dulu**

```text
pahami dan rekap konteks sebenarnya apa yang terjadi? dan rekap informasi ulang apa adanya apa isi dan sampel dari

1. csv
2. pdf

yang hr berikan, dan diskusi dulu rencana sdlc kita gimana, jangan dulu kerjakan apapun
```

- Tujuan: paham permintaan dan datanya sebelum ada satu baris kode.
- Dipakai: ringkasan isi CSV dan PDF sebagai titik awal pertanyaan untuk Pak Dedi.

**Menyusun rencana**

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

- Tujuan: membuat AI bertanya dulu, supaya keputusannya saya yang ambil.
- Dipakai: urutan kerja bertahap. Ditolak: saran AI memakai Hono. Saya pakai Express, karena itu yang biasa saya pakai dan bisa saya jelaskan.

**Menguji keputusan sebelum membuat halaman web**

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

- Tujuan: paham alasan rancangannya sebelum lanjut ke halaman web.
- Dipakai: bon dobel tetap disimpan (rancangan awal AI, nomor bon sebagai PRIMARY KEY, akan membuangnya) dan upload tetap mengganti data lama. Diubah: `npm create vite` yang saya tempel tidak dipakai, Vite dipasang di proyek yang sama.

## 3. Hal janggal di data

- Mesin 4 dicatat dalam kilo. Ada titik saya baca ton, tanpa titik saya baca kilo.
- 9 bon tercatat dua kali (7,850 ton). Dihitung sekali, dan tetap tampil di daftar "tidak dihitung".
- 8 bon TRIAL (9,095 ton), ditulis dua cara. Dicocokkan sebagai kata, jadi `TRIAL2` terbuang dan `INDUSTRIAL` tidak.
- BK-0578 (160 kg) dan BK-0777 (71 kg) retur tanpa keterangan, tepat setelah trial. Tetap mengurangi pemakaian. Kalau ternyata sisa trial, total naik 0,231 ton.
- Keenam bon 30 November tercatat sebelum 07.00, jadi masuk minggu 23 sampai 29 November. Itu sebabnya tidak ada rekap minggu 30 November.
- Dua bon tertulis `1.000`. Kalau file disimpan ulang di Excel, itu jadi `1` dan terbaca 1 kg. Belum saya tangani.

Satu asumsi lagi: soal tidak bilang cara mengurutkan mesin. Saya pakai urutan teks, jadi `M10` muncul sebelum `M2`.

## 4. Yang sengaja tidak saya bangun

- **Filter bulan.** Satu minggu bisa milik dua bulan, jadi "rekap November" butuh aturan yang tidak diminta.
- **Login dan deployment.** Soal bilang tidak perlu.
- **Kolom satuan.** Aturan titik sudah cukup untuk file ini.
- **Tanggal berlaku aturan shift**, supaya minggu lama tidak ikut berubah saat jam shift diganti. Soal minta ini cukup dijelaskan di video.
