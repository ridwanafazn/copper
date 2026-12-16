import type { BarisRekap } from '../core/rekap.ts';

// timeZone UTC: tanggal dari server tidak punya jam, jangan sampai bergeser karena zona waktu laptop.
const bentukTanggal = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const bentukTon = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const ENAM_HARI = 6 * 24 * 60 * 60 * 1000;

export const ton = (kg: number) => bentukTon.format(kg / 1000);
export const jam = (hhmm: string) => hhmm.replace(':', '.');
export const tanggal = (iso: string) => bentukTanggal.format(Date.parse(iso));
export const rentangMinggu = (senin: string) => bentukTanggal.formatRange(Date.parse(senin), Date.parse(senin) + ENAM_HARI);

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
