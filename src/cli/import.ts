import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bacaCsv } from '../core/csv.ts';
import { bukaDb, simpan } from '../core/db.ts';
import { hitungRekap } from '../core/rekap.ts';
import { cetakRingkasan } from './ringkasan.ts';

const LOKASI_DB = fileURLToPath(new URL('../../rekap.db', import.meta.url));

const [masukan] = process.argv.slice(2);
if (!masukan) {
  console.error('Cara pakai: npm run import -- data.csv');
  process.exit(1);
}

try {
  // npm menjalankan script dari folder proyek, INIT_CWD adalah folder tempat perintahnya diketik.
  // File dibaca dulu sampai selesai, baru database disentuh.
  const data = bacaCsv(readFileSync(resolve(process.env.INIT_CWD ?? '', masukan), 'utf8'));
  const db = bukaDb(LOKASI_DB);
  simpan(db, data);
  db.close();
  cetakRingkasan(data, hitungRekap(data.bon));
  console.log(`Tersimpan di ${LOKASI_DB}`);
} catch (galat) {
  console.error(`Gagal: ${(galat as Error).message}`);
  process.exit(1);
}
