import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { type Bon, bacaCsv } from '../src/core/csv.ts';
import { hariProduksi, hitungRekap, seninDari } from '../src/core/rekap.ts';

let nomor = 0;
const bon = (ubah: Partial<Bon> = {}): Bon => ({
  noBukti: `BK-${++nomor}`,
  tanggal: '2026-11-04',
  jam: '10:00',
  mesin: 'M1',
  jenis: 'AMBIL',
  jumlahKg: 1000,
  keterangan: '',
  ...ubah,
});

test('batas hari produksi', () => {
  assert.equal(hariProduksi('2026-11-04', '06:59'), '2026-11-03', '06.59 masih kemarin');
  assert.equal(hariProduksi('2026-11-04', '07:00'), '2026-11-04', '07.00 sudah hari baru');
  assert.equal(hariProduksi('2026-11-04', '00:00'), '2026-11-03', '00.00 masih kemarin');
  assert.equal(hariProduksi('2026-11-04', '23:00'), '2026-11-04', '23.00 tetap tanggal itu');
  assert.equal(hariProduksi('2027-01-01', '03:00'), '2026-12-31', 'mundur melewati tahun');
});

test('minggu mulai hari Senin', () => {
  assert.equal(seninDari('2026-11-23'), '2026-11-23', 'Senin');
  assert.equal(seninDari('2026-11-29'), '2026-11-23', 'Minggu');
  assert.equal(seninDari('2027-01-01'), '2026-12-28', 'minggu yang melewati tahun');
});

test('Senin tetap Senin di zona waktu mana pun', () => {
  const asal = process.env.TZ;
  try {
    for (const zona of ['America/New_York', 'Asia/Jakarta', 'Pacific/Kiritimati']) {
      process.env.TZ = zona;
      assert.equal(seninDari('2026-11-23'), '2026-11-23', zona);
    }
  } finally {
    if (asal === undefined) delete process.env.TZ;
    else process.env.TZ = asal;
  }
});

test('Senin jam 06.56 masuk minggu sebelumnya', () => {
  const { rekap } = hitungRekap([bon({ tanggal: '2026-11-23', jam: '06:56' })]);
  assert.equal(rekap[0]!.mingguMulai, '2026-11-16');
});

test('retur mengurangi, dan habis persis hasilnya 0', () => {
  const { rekap } = hitungRekap([
    bon({ jumlahKg: 300 }),
    bon({ jenis: 'RETUR', jumlahKg: 100 }),
    bon({ jenis: 'RETUR', jumlahKg: 200 }),
  ]);
  assert.deepEqual(rekap, [{ mingguMulai: '2026-11-02', mesin: 'M1', pemakaianKg: 0, jumlahBon: 3 }]);
});

test('bon yang sama persis dihitung sekali', () => {
  const asli = bon();
  const { rekap, tidakDihitung } = hitungRekap([asli, { ...asli }]);
  assert.equal(rekap[0]!.pemakaianKg, 1000);
  assert.deepEqual(tidakDihitung, [{ bon: asli, alasan: 'dobel' }]);
});

test('nomor sama tapi isi beda tidak dianggap dobel biasa', () => {
  const asli = bon();
  const lain = { ...asli, jumlahKg: 900 };
  const { rekap, tidakDihitung } = hitungRekap([asli, lain]);
  assert.equal(rekap[0]!.pemakaianKg, 1000);
  assert.deepEqual(tidakDihitung, [{ bon: lain, alasan: 'nomor sama, isi beda' }]);
});

test('TRIAL tidak dihitung, apa pun huruf besar kecilnya', () => {
  for (const keterangan of ['TRIAL', 'TRIAL dies baru', 'trial', 'dies baru (Trial)', 'TRIAL2', 'TRIAL_2']) {
    const { rekap, tidakDihitung } = hitungRekap([bon({ keterangan })]);
    assert.deepEqual(rekap, [], keterangan);
    assert.equal(tidakDihitung[0]!.alasan, 'trial', keterangan);
  }
});

test('keterangan lain tetap dihitung, termasuk kata yang mengandung "trial"', () => {
  for (const keterangan of ['', 'lembur', 'ganti dies', 'pesanan INDUSTRIAL']) {
    assert.equal(hitungRekap([bon({ keterangan })]).rekap[0]?.pemakaianKg, 1000, keterangan);
  }
});

test('urut menurut minggu, lalu mesin sebagai teks (M10 sebelum M2)', () => {
  const { rekap } = hitungRekap([
    bon({ tanggal: '2026-11-11', mesin: 'M1' }),
    bon({ mesin: 'M2' }),
    bon({ mesin: 'M10' }),
  ]);
  assert.deepEqual(
    rekap.map((r) => `${r.mingguMulai} ${r.mesin}`),
    ['2026-11-02 M10', '2026-11-02 M2', '2026-11-09 M1'],
  );
});

// Angka pembanding dihitung terpisah dengan skrip Python, sebelum kode ini ditulis.
test('data asli pemakaian_bahan.csv', () => {
  const isi = readFileSync(new URL('../pemakaian_bahan.csv', import.meta.url), 'utf8');
  const data = bacaCsv(isi);
  assert.deepEqual(data.tidakTerbaca, []);
  const { rekap, dihitung, tidakDihitung } = hitungRekap(data.bon);

  assert.deepEqual(
    rekap.map((r) => [r.mingguMulai, r.mesin, r.pemakaianKg]),
    [
      ['2026-11-02', 'M1', 28731], ['2026-11-02', 'M2', 16164], ['2026-11-02', 'M3', 21822], ['2026-11-02', 'M4', 17587], ['2026-11-02', 'M5', 28789],
      ['2026-11-09', 'M1', 25935], ['2026-11-09', 'M2', 16196], ['2026-11-09', 'M3', 21345], ['2026-11-09', 'M4', 18060], ['2026-11-09', 'M5', 24993],
      ['2026-11-16', 'M1', 26446], ['2026-11-16', 'M2', 18015], ['2026-11-16', 'M3', 34593], ['2026-11-16', 'M4', 17374], ['2026-11-16', 'M5', 31399],
      ['2026-11-23', 'M1', 20242], ['2026-11-23', 'M2', 16487], ['2026-11-23', 'M3', 22625], ['2026-11-23', 'M4', 17760], ['2026-11-23', 'M5', 32113],
    ],
  );
  assert.equal(tidakDihitung.filter((t) => t.alasan === 'dobel').length, 9);
  assert.equal(tidakDihitung.filter((t) => t.alasan === 'trial').length, 8);
  assert.equal(tidakDihitung.length, 17);
  assert.equal(rekap.reduce((n, r) => n + r.jumlahBon, 0), 466);

  // Daftar bon yang dihitung, kalau dijumlahkan lagi per minggu dan mesin, harus persis sama dengan rekap.
  assert.equal(dihitung.length, 466);
  const ulang = new Map<string, number>();
  for (const { bon, mingguMulai } of dihitung) {
    const kunci = `${mingguMulai} ${bon.mesin}`;
    ulang.set(kunci, (ulang.get(kunci) ?? 0) + (bon.jenis === 'RETUR' ? -bon.jumlahKg : bon.jumlahKg));
  }
  assert.deepEqual(ulang, new Map(rekap.map((r) => [`${r.mingguMulai} ${r.mesin}`, r.pemakaianKg])));
});

test('bon TRIAL tidak memesan nomor: bon asli bernomor sama yang datang sesudahnya tetap dihitung', () => {
  const trial = bon({ jumlahKg: 500, keterangan: 'TRIAL' });
  const asli = { ...trial, jumlahKg: 900, keterangan: '' };
  const { rekap, tidakDihitung } = hitungRekap([trial, asli]);
  assert.deepEqual(rekap.map((r) => [r.pemakaianKg, r.jumlahBon]), [[900, 1]]);
  assert.deepEqual(tidakDihitung, [{ bon: trial, alasan: 'trial' }]);
});

test('bon TRIAL yang tercatat dua kali: dua-duanya trial, bukan dobel', () => {
  const trial = bon({ keterangan: 'TRIAL' });
  const { tidakDihitung } = hitungRekap([trial, { ...trial }]);
  assert.deepEqual(tidakDihitung.map((t) => t.alasan), ['trial', 'trial']);
});

test('nomor bon tidak membedakan huruf besar kecil', () => {
  const data = bacaCsv(
    'no_bukti,tanggal,jam,mesin,jenis,jumlah,keterangan\n' +
      'K-3,2026-11-03,11:00,M3,AMBIL,700,\n' +
      'k-3,2026-11-03,11:00,M3,AMBIL,700,\n',
  );
  const { rekap, tidakDihitung } = hitungRekap(data.bon);
  assert.deepEqual(rekap.map((r) => [r.pemakaianKg, r.jumlahBon]), [[700, 1]]);
  assert.deepEqual(tidakDihitung.map((t) => [t.bon.noBukti, t.alasan]), [['K-3', 'dobel']]);
});
