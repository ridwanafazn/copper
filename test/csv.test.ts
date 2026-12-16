import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bacaCsv } from '../src/core/csv.ts';

const HEADER = 'no_bukti,tanggal,jam,mesin,jenis,jumlah,keterangan';
const baca = (baris: string) => bacaCsv(`${HEADER}\n${baris}\n`);
const satu = (jumlah: string, jam = '10:00') => baca(`BK-1,2026-11-02,${jam},M1,AMBIL,${jumlah},`)[0]!;

test('satu baris lengkap', () => {
  assert.deepEqual(baca('BK-0424,2026-11-03,02:52,M2,AMBIL,0.764,lembur'), [
    {
      noBukti: 'BK-0424',
      tanggal: '2026-11-03',
      jam: '02:52',
      mesin: 'M2',
      jenis: 'AMBIL',
      jumlahKg: 764,
      keterangan: 'lembur',
    },
  ]);
});

test('ada titik = ton, tanpa titik = kg', () => {
  assert.equal(satu('0.764').jumlahKg, 764);
  assert.equal(satu('1.000').jumlahKg, 1000);
  assert.equal(satu('1.5').jumlahKg, 1500);
  assert.equal(satu('.07').jumlahKg, 70);
  assert.equal(satu('961').jumlahKg, 961);
  assert.equal(satu('45').jumlahKg, 45);
  assert.equal(satu('1004').jumlahKg, 1004);
});

test('jam dinormalisasi ke dua digit', () => {
  assert.equal(satu('1.0', '6:30').jam, '06:30');
  assert.equal(satu('1.0', '06:59:59').jam, '06:59');
});

test('BOM, CRLF, urutan kolom berbeda, dan spasi', () => {
  const isi = '﻿mesin, no_bukti,jam,tanggal,jumlah,jenis,keterangan\r\nm4, BK-9 ,07:00,2026-11-02,961,retur,\r\n';
  assert.deepEqual(bacaCsv(isi), [
    { noBukti: 'BK-9', tanggal: '2026-11-02', jam: '07:00', mesin: 'M4', jenis: 'RETUR', jumlahKg: 961, keterangan: '' },
  ]);
});

test('koma di dalam tanda kutip tidak memecah kolom', () => {
  assert.equal(baca('BK-1,2026-11-02,10:00,M1,AMBIL,1.0,"lembur, ganti dies"')[0]!.keterangan, 'lembur, ganti dies');
});

test('baris kosong sisa Excel dilewati', () => {
  assert.equal(baca('BK-1,2026-11-02,10:00,M1,AMBIL,1.0,\n,,,,,,\n\n,,,,,,').length, 1);
});

test('kolom kurang ditolak', () => {
  assert.throws(() => bacaCsv('no_bukti,tanggal\nBK-1,2026-11-02\n'), /Kolom tidak ditemukan: jam/);
});

test('file kosong ditolak', () => {
  assert.throws(() => bacaCsv(''), /kosong/);
});

test('nilai rusak ditolak, dengan nomor barisnya', () => {
  const kasus: [string, RegExp][] = [
    [',2026-11-02,10:00,M1,AMBIL,1.0,', /Baris 2: no_bukti kosong/],
    ['BK-1,2026-02-31,10:00,M1,AMBIL,1.0,', /Baris 2: tanggal/],
    ['BK-1,02/11/2026,10:00,M1,AMBIL,1.0,', /Baris 2: tanggal/],
    ['BK-1,2026-11-02,25:00,M1,AMBIL,1.0,', /Baris 2: jam/],
    ['BK-1,2026-11-02,10:00,,AMBIL,1.0,', /Baris 2: mesin kosong/],
    ['BK-1,2026-11-02,10:00,M1,PINJAM,1.0,', /Baris 2: jenis/],
    ['BK-1,2026-11-02,10:00,M1,AMBIL,abc,', /Baris 2: jumlah/],
    ['BK-1,2026-11-02,10:00,M1,AMBIL,,', /Baris 2: jumlah/],
    ['BK-1,2026-11-02,10:00,M1,AMBIL,-1.0,', /Baris 2: jumlah/],
    ['BK-1,2026-11-02,10:00,M1,AMBIL,1.2345,', /Baris 2: jumlah/],
  ];
  for (const [baris, pesan] of kasus) assert.throws(() => baca(baris), pesan, baris);
});

test('semua baris rusak dilaporkan sekaligus', () => {
  assert.throws(
    () => baca('BK-1,2026-11-02,10:00,M1,AMBIL,abc,\nBK-2,2026-11-02,99:00,M1,AMBIL,1.0,'),
    /Baris 2: jumlah[\s\S]*Baris 3: jam/,
  );
});
