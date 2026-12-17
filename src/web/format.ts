import { type BarisRekap, hariProduksi, seninDari } from '../core/rekap.ts';
import type { Laporan } from '../server/app.ts';

// timeZone UTC: tanggal dari server tidak punya jam, jangan sampai bergeser karena zona waktu laptop.
const bentukTanggal = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const bentukTon = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const ENAM_HARI = 6 * 24 * 60 * 60 * 1000;

export const ton = (kg: number) => bentukTon.format(kg / 1000);
export const jam = (hhmm: string) => hhmm.replace(':', '.');
export const tanggal = (iso: string) => bentukTanggal.format(Date.parse(iso));
export const rentangMinggu = (senin: string) => bentukTanggal.formatRange(Date.parse(senin), Date.parse(senin) + ENAM_HARI);

const bentukBulan = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const namaBulan = (bulan: string) => bentukBulan.format(Date.parse(`${bulan}-01`));

// Satu minggu bisa milik dua bulan. Seluruh minggu masuk ke bulan hari Seninnya, supaya angka mingguan tidak terpotong.
const bulanMinggu = (senin: string) => senin.slice(0, 7);
const bulanBon = (tgl: string, waktu: string) => bulanMinggu(seninDari(hariProduksi(tgl, waktu)));

// bulan '' berarti semua bulan.
export function saringBulan(data: Laporan, bulan: string): Laporan {
  if (!bulan) return data;
  return {
    ...data,
    rekap: data.rekap.filter((r) => bulanMinggu(r.mingguMulai) === bulan),
    dihitung: data.dihitung.filter((d) => bulanMinggu(d.mingguMulai) === bulan),
    tidakDihitung: data.tidakDihitung.filter((t) => bulanBon(t.bon.tanggal, t.bon.jam) === bulan),
    tidakTerbaca: [], // tidak punya tanggal, jadi hanya tampil di Semua bulan
  };
}

// Dua belas bulan untuk tiap tahun yang ada di data, supaya bulan yang kosong pun bisa dipilih.
export function pilihanBulan(data: Laporan) {
  const ada = new Set([
    ...data.rekap.map((r) => bulanMinggu(r.mingguMulai)),
    ...data.tidakDihitung.map((t) => bulanBon(t.bon.tanggal, t.bon.jam)),
  ]);
  const tahun = [...new Set([...ada].map((b) => b.slice(0, 4)))].sort();
  return tahun.flatMap((t) =>
    Array.from({ length: 12 }, (_, i) => {
      const nilai = `${t}-${String(i + 1).padStart(2, '0')}`;
      return { nilai, ada: ada.has(nilai) };
    }),
  );
}

// Berapa kali satu bon tercatat di file: yang pertama, ditambah tiap salinannya yang persis sama.
export function kaliMuncul(tidakDihitung: Laporan['tidakDihitung']) {
  const kali = new Map<string, number>();
  for (const { bon, alasan } of tidakDihitung) {
    if (alasan === 'dobel') kali.set(bon.noBukti, (kali.get(bon.noBukti) ?? 1) + 1);
  }
  return kali;
}

const jumlahkan = (angka: number[]) => angka.reduce((a, b) => a + b, 0);

// Daftar {minggu, mesin, kg} dari server disusun jadi tabel: minggu ke bawah, mesin ke samping.
export function susunTabel(rekap: BarisRekap[]) {
  const mesin = [...new Set(rekap.map((r) => r.mesin))].sort();
  const minggu = [...new Set(rekap.map((r) => r.mingguMulai))].sort();

  const baris = minggu.map((mingguMulai) => {
    const milikMinggu = rekap.filter((r) => r.mingguMulai === mingguMulai);
    return {
      mingguMulai,
      // undefined = tidak ada bon sama sekali. Beda dengan 0 = ada bon tapi habis diretur.
      sel: mesin.map((m) => milikMinggu.find((r) => r.mesin === m)?.pemakaianKg),
      total: jumlahkan(milikMinggu.map((r) => r.pemakaianKg)),
    };
  });

  return {
    mesin,
    baris,
    totalMesin: mesin.map((m) => jumlahkan(rekap.filter((r) => r.mesin === m).map((r) => r.pemakaianKg))),
    total: jumlahkan(rekap.map((r) => r.pemakaianKg)),
  };
}
