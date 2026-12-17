import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type TestContext, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { keCsv } from '../src/core/rekap.ts';

const lokasi = (relatif: string) => fileURLToPath(new URL(relatif, import.meta.url));
const laporan = (...argumen: string[]) =>
  spawnSync(process.execPath, [lokasi('../src/cli/laporan.ts'), ...argumen], { encoding: 'utf8' });

function folderSementara(t: TestContext): string {
  const folder = mkdtempSync(join(tmpdir(), 'laporan-'));
  t.after(() => rmSync(folder, { recursive: true }));
  return folder;
}

test('format ton: nol, minus, dan tiga desimal', () => {
  const baris = (pemakaianKg: number) => keCsv([{ mingguMulai: '2026-11-02', mesin: 'M1', pemakaianKg, jumlahBon: 1 }]).split('\n')[1];
  assert.equal(baris(0), '2026-11-02,M1,0.000');
  assert.equal(baris(-231), '2026-11-02,M1,-0.231');
  assert.equal(baris(1005), '2026-11-02,M1,1.005');
  assert.equal(baris(12450), '2026-11-02,M1,12.450');
});

test('nama mesin yang mengandung koma atau kutip tetap satu kolom', () => {
  const baris = (mesin: string) => keCsv([{ mingguMulai: '2026-11-02', mesin, pemakaianKg: 1250, jumlahBon: 1 }]).split('\n')[1];
  assert.equal(baris('M1, LINI B'), '2026-11-02,"M1, LINI B",1.250');
  assert.equal(baris('DIES 2"'), '2026-11-02,"DIES 2""",1.250');
});

// File pembanding dibuat terpisah dengan skrip Python, bukan oleh kode ini.
test('output untuk data asli sama persis, byte per byte', (t) => {
  const keluaran = join(folderSementara(t), 'hasil.csv');
  const { status, stderr } = laporan(lokasi('../pemakaian_bahan.csv'), keluaran);
  assert.equal(status, 0, stderr);
  assert.equal(readFileSync(keluaran, 'utf8'), readFileSync(lokasi('fixtures/expected-pemakaian.csv'), 'utf8'));
});

test('satu baris rusak: laporan tetap keluar, barisnya disebut', (t) => {
  const folder = folderSementara(t);
  const masukan = join(folder, 'masukan.csv');
  const keluaran = join(folder, 'hasil.csv');
  writeFileSync(
    masukan,
    'no_bukti,tanggal,jam,mesin,jenis,jumlah,keterangan\n' +
      'BK-1,2026-11-04,10:00,M1,AMBIL,1.250,\n' +
      'BK-2,2026-11-04,07.00,M1,AMBIL,1.000,\n',
  );
  const { status, stderr } = laporan(masukan, keluaran);
  assert.equal(status, 0, stderr);
  assert.match(stderr, /baris 3 tidak terbaca.*jam "07.00"/);
  assert.equal(readFileSync(keluaran, 'utf8'), 'minggu_mulai,mesin,pemakaian_ton\n2026-11-02,M1,1.250\n');
});

test('file output sama dengan input ditolak, file asli tidak berubah', (t) => {
  const masukan = join(folderSementara(t), 'data.csv');
  const asli = readFileSync(lokasi('../pemakaian_bahan.csv'), 'utf8');
  writeFileSync(masukan, asli);
  const { status, stderr } = laporan(masukan, masukan);
  assert.equal(status, 1);
  assert.match(stderr, /sama dengan file input/);
  assert.equal(readFileSync(masukan, 'utf8'), asli);
});

test('input tidak ada: gagal tanpa membuat file output', (t) => {
  const folder = folderSementara(t);
  const { status, stderr } = laporan(join(folder, 'tidak-ada.csv'), join(folder, 'hasil.csv'));
  assert.equal(status, 1);
  assert.match(stderr, /Gagal: ENOENT/);
  assert.equal(existsSync(join(folder, 'hasil.csv')), false);
});

test('argumen kurang: tampilkan cara pakai', () => {
  const { status, stderr } = laporan();
  assert.equal(status, 1);
  assert.match(stderr, /Cara pakai: npm run laporan -- input.csv output.csv/);
});
