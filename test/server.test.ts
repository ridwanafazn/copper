import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { type TestContext, test } from 'node:test';
import { bacaCsv } from '../src/core/csv.ts';
import { bukaDb } from '../src/core/db.ts';
import { BATAS_SHIFT3, hitungRekap } from '../src/core/rekap.ts';
import { buatApp } from '../src/server/app.ts';

const dataAsli = readFileSync(new URL('../pemakaian_bahan.csv', import.meta.url), 'utf8');

async function jalankan(t: TestContext) {
  const db = bukaDb(':memory:');
  const server = buatApp(db).listen(0, '127.0.0.1');
  await new Promise((selesai) => server.once('listening', selesai));
  t.after(() => {
    server.close();
    db.close();
  });
  const api = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  return {
    ambil: async () => (await fetch(`${api}/rekap`)).json(),
    unggah: (isi: string) => fetch(`${api}/unggah`, { method: 'POST', headers: { 'Content-Type': 'text/csv' }, body: isi }),
  };
}

test('sebelum ada file yang diunggah, rekapnya kosong', async (t) => {
  const { ambil } = await jalankan(t);
  assert.deepEqual(await ambil(), { rekap: [], dihitung: [], tidakDihitung: [], tidakTerbaca: [], jumlahBon: 0, batasShift3: BATAS_SHIFT3 });
});

test('setelah unggah, rekap di API sama dengan hasil hitungRekap', async (t) => {
  const { ambil, unggah } = await jalankan(t);
  assert.equal((await unggah(dataAsli)).status, 200);
  assert.deepEqual(await ambil(), {
    ...hitungRekap(bacaCsv(dataAsli).bon),
    tidakTerbaca: [],
    jumlahBon: 483,
    batasShift3: BATAS_SHIFT3,
  });
});

test('file yang salah ditolak dengan pesan, data lama tidak berubah', async (t) => {
  const { ambil, unggah } = await jalankan(t);
  await unggah(dataAsli);
  const jawaban = await unggah('nama,umur\nDedi,45\n');
  assert.equal(jawaban.status, 400);
  assert.match(((await jawaban.json()) as { galat: string }).galat, /Kolom tidak ditemukan/);
  assert.equal(((await ambil()) as { jumlahBon: number }).jumlahBon, 483);
});
