import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { bacaCsv } from '../core/csv.ts';
import { hitungRekap, keCsv } from '../core/rekap.ts';
import { cetakRingkasan } from './ringkasan.ts';

const [masukan, keluaran] = process.argv.slice(2);
if (!masukan || !keluaran) {
  console.error('Cara pakai: npm run laporan -- input.csv output.csv');
  process.exit(1);
}

// npm menjalankan script dari folder proyek, INIT_CWD adalah folder tempat perintahnya diketik.
const folder = process.env.INIT_CWD ?? process.cwd();
const dari = resolve(folder, masukan);
const ke = resolve(folder, keluaran);

// Laporan dihitung langsung dari file input, tidak tergantung isi database.
try {
  const data = bacaCsv(readFileSync(dari, 'utf8'));
  if (existsSync(ke) && realpathSync.native(ke) === realpathSync.native(dari)) {
    throw new Error('file output sama dengan file input, data aslinya akan tertimpa');
  }
  const hasil = hitungRekap(data.bon);
  writeFileSync(ke, keCsv(hasil.rekap));
  cetakRingkasan(data, hasil);
  console.log(`Laporan disimpan di ${ke}`);
} catch (galat) {
  console.error(`Gagal: ${(galat as Error).message}`);
  process.exit(1);
}
