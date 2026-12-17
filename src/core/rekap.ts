import type { Bon } from './csv.ts';

// Shift 3 selesai sebelum jam ini. Bon sebelum jam ini dihitung ke hari kemarin.
export const BATAS_SHIFT3 = '07:00';
if (!/^\d\d:\d\d$/.test(BATAS_SHIFT3)) throw new Error('BATAS_SHIFT3 harus dua digit, contoh 06:00');
export type Alasan = 'dobel' | 'nomor sama, isi beda' | 'trial';
export type BarisRekap = { mingguMulai: string; mesin: string; pemakaianKg: number; jumlahBon: number };
export type HasilRekap = {
  rekap: BarisRekap[];
  dihitung: { bon: Bon; mingguMulai: string }[];
  tidakDihitung: { bon: Bon; alasan: Alasan }[];
};

const SEHARI = 24 * 60 * 60 * 1000;

function geserHari(tanggal: string, hari: number): string {
  return new Date(Date.parse(tanggal) + hari * SEHARI).toISOString().slice(0, 10);
}

export function hariProduksi(tanggal: string, jam: string): string {
  return jam < BATAS_SHIFT3 ? geserHari(tanggal, -1) : tanggal;
}

export function seninDari(tanggal: string): string {
  // getUTCDay, bukan getDay: getDay ikut zona waktu laptop, Senin bisa terbaca Minggu.
  const hari = new Date(Date.parse(tanggal)).getUTCDay(); // 0 = Minggu, 1 = Senin
  return geserHari(tanggal, -((hari + 6) % 7));
}

export function hitungRekap(daftarBon: Bon[]): HasilRekap {
  const sudahAda = new Map<string, string>();
  const total = new Map<string, BarisRekap>();
  const dihitung: HasilRekap['dihitung'] = [];
  const tidakDihitung: HasilRekap['tidakDihitung'] = [];

  for (const bon of daftarBon) {
    // Dicek sebelum nomor bon, supaya bon trial tidak memesan nomor yang dipakai bon asli sesudahnya.
    // Tidak boleh diapit huruf: "TRIAL2" terbuang, "INDUSTRIAL" tetap dihitung.
    if (/(?<![a-z])trial(?![a-z])/i.test(bon.keterangan)) {
      tidakDihitung.push({ bon, alasan: 'trial' });
      continue;
    }

    const isi = JSON.stringify(bon);
    const pertama = sudahAda.get(bon.noBukti);
    if (pertama !== undefined) {
      tidakDihitung.push({ bon, alasan: isi === pertama ? 'dobel' : 'nomor sama, isi beda' });
      continue;
    }
    sudahAda.set(bon.noBukti, isi);

    const mingguMulai = seninDari(hariProduksi(bon.tanggal, bon.jam));
    const kunci = `${mingguMulai} ${bon.mesin}`;
    const baris = total.get(kunci) ?? { mingguMulai, mesin: bon.mesin, pemakaianKg: 0, jumlahBon: 0 };
    baris.pemakaianKg += bon.jenis === 'RETUR' ? -bon.jumlahKg : bon.jumlahKg;
    baris.jumlahBon += 1;
    total.set(kunci, baris);
    dihitung.push({ bon, mingguMulai });
  }

  const rekap = [...total.values()].sort((a, b) => banding(a.mingguMulai, b.mingguMulai) || banding(a.mesin, b.mesin));
  return { rekap, dihitung, tidakDihitung };
}

// Urutan teks biasa, sama dengan sort() di Python dan ORDER BY di SQL: M10 sebelum M2.
function banding(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function keCsv(rekap: BarisRekap[]): string {
  const baris = rekap.map((r) => `${r.mingguMulai},${kutip(r.mesin)},${(r.pemakaianKg / 1000).toFixed(3)}`);
  return ['minggu_mulai,mesin,pemakaian_ton', ...baris, ''].join('\n');
}

function kutip(teks: string): string {
  return /[",\r\n]/.test(teks) ? `"${teks.replaceAll('"', '""')}"` : teks;
}
