import type { HasilBaca } from '../core/csv.ts';
import type { HasilRekap } from '../core/rekap.ts';

export function cetakRingkasan(data: HasilBaca, hasil: HasilRekap): void {
  const jumlah = new Map<string, number>([['dihitung', data.bon.length - hasil.tidakDihitung.length]]);
  for (const { alasan } of hasil.tidakDihitung) jumlah.set(alasan, (jumlah.get(alasan) ?? 0) + 1);
  if (data.tidakTerbaca.length > 0) jumlah.set('tidak terbaca', data.tidakTerbaca.length);

  console.log(`${data.bon.length + data.tidakTerbaca.length} baris dibaca`);
  for (const [nama, n] of jumlah) console.log(`${String(n).padStart(5)} ${nama}`);

  for (const { bon, alasan } of hasil.tidakDihitung) {
    if (alasan === 'nomor sama, isi beda') {
      console.warn(`Perhatian: ${bon.noBukti} muncul lagi dengan isi berbeda. Hanya yang pertama yang dihitung.`);
    }
  }
  for (const { baris, alasan } of data.tidakTerbaca) {
    console.warn(`Perhatian: baris ${baris} tidak terbaca dan tidak dihitung: ${alasan}`);
  }
}
