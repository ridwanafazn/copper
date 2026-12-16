import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { type Bon, type HasilBaca, bacaCsv } from '../src/core/csv.ts';
import { bukaDb, muat, simpan } from '../src/core/db.ts';

const bon: Bon = {
  noBukti: 'BK-1',
  tanggal: '2026-11-04',
  jam: '10:00',
  mesin: 'M1',
  jenis: 'AMBIL',
  jumlahKg: 1000,
  keterangan: '',
};
const lama: HasilBaca = { bon: [bon], tidakTerbaca: [{ baris: 3, alasan: 'jam kosong' }] };

test('yang dibaca dari database sama persis dengan isi CSV, termasuk bon dobel', () => {
  const data = bacaCsv(readFileSync(new URL('../pemakaian_bahan.csv', import.meta.url), 'utf8'));
  const db = bukaDb(':memory:');
  simpan(db, data);
  assert.equal(muat(db).bon.length, 483);
  assert.deepEqual(muat(db), data);
});

test('impor kedua menggantikan yang pertama', () => {
  const baru: HasilBaca = { bon: [{ ...bon, noBukti: 'BK-2' }], tidakTerbaca: [] };
  const db = bukaDb(':memory:');
  simpan(db, lama);
  simpan(db, baru);
  assert.deepEqual(muat(db), baru);
});

test('impor yang gagal di tengah jalan tidak merusak data lama', () => {
  const db = bukaDb(':memory:');
  simpan(db, lama);
  const rusak: HasilBaca = { bon: [{ ...bon, noBukti: 'BK-2' }, { ...bon, jumlahKg: -1 }], tidakTerbaca: [] };
  assert.throws(() => simpan(db, rusak), /CHECK constraint failed/);
  assert.deepEqual(muat(db), lama);
});
