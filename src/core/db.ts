import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import type { Bon, HasilBaca, TidakTerbaca } from './csv.ts';

// Dipakai npm run import dan halaman web, supaya keduanya membaca file yang sama.
export const LOKASI_DB = fileURLToPath(new URL('../../rekap.db', import.meta.url));

// Yang disimpan hanya isi bon. Hari produksi dan minggu dihitung saat data dibaca,
// jadi kalau aturan shift berubah, tidak perlu impor ulang.
const SKEMA = `
  CREATE TABLE IF NOT EXISTS bon (
    id         INTEGER PRIMARY KEY, -- urutan di file: kalau bon dobel, yang pertama yang dihitung
    no_bukti   TEXT    NOT NULL,    -- sengaja tidak UNIQUE: bon dobel harus tersimpan supaya bisa ditampilkan
    tanggal    TEXT    NOT NULL,    -- YYYY-MM-DD
    jam        TEXT    NOT NULL,    -- HH:MM
    mesin      TEXT    NOT NULL,
    jenis      TEXT    NOT NULL CHECK (jenis IN ('AMBIL', 'RETUR')),
    jumlah_kg  INTEGER NOT NULL CHECK (jumlah_kg >= 0),
    keterangan TEXT    NOT NULL
  ) STRICT;

  CREATE TABLE IF NOT EXISTS tidak_terbaca (
    baris  INTEGER PRIMARY KEY, -- nomor baris di file CSV
    alasan TEXT    NOT NULL
  ) STRICT;
`;

export function bukaDb(lokasi: string): DatabaseSync {
  const db = new DatabaseSync(lokasi);
  db.exec(SKEMA);
  return db;
}

// Isi lama diganti seluruhnya, dalam satu transaksi: kalau gagal di tengah, data lama tetap utuh.
export function simpan(db: DatabaseSync, data: HasilBaca): void {
  if (data.bon.length === 0) throw new Error('File tidak berisi satu bon pun, data lama tidak diganti');

  const tambahBon = db.prepare(
    'INSERT INTO bon (no_bukti, tanggal, jam, mesin, jenis, jumlah_kg, keterangan) VALUES (?, ?, ?, ?, ?, ?, ?)',
  );
  const tambahTidakTerbaca = db.prepare('INSERT INTO tidak_terbaca (baris, alasan) VALUES (?, ?)');

  db.exec('BEGIN');
  try {
    db.exec('DELETE FROM bon; DELETE FROM tidak_terbaca;');
    for (const b of data.bon) tambahBon.run(b.noBukti, b.tanggal, b.jam, b.mesin, b.jenis, b.jumlahKg, b.keterangan);
    for (const t of data.tidakTerbaca) tambahTidakTerbaca.run(t.baris, t.alasan);
    db.exec('COMMIT');
  } catch (galat) {
    db.exec('ROLLBACK');
    throw galat;
  }
}

export function muat(db: DatabaseSync): HasilBaca {
  const bon = db
    .prepare('SELECT no_bukti AS noBukti, tanggal, jam, mesin, jenis, jumlah_kg AS jumlahKg, keterangan FROM bon ORDER BY id')
    .all();
  const tidakTerbaca = db.prepare('SELECT baris, alasan FROM tidak_terbaca ORDER BY baris').all();

  // node:sqlite mengembalikan objek tanpa prototype, disalin jadi objek biasa
  return {
    bon: bon.map((r) => ({ ...r })) as unknown as Bon[],
    tidakTerbaca: tidakTerbaca.map((r) => ({ ...r })) as unknown as TidakTerbaca[],
  };
}
