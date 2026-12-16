import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bacaCsv } from '../src/core/csv.ts';

const HEADER = 'no_bukti,tanggal,jam,mesin,jenis,jumlah,keterangan';
const BAIK = 'BK-0,2026-11-02,10:00,M1,AMBIL,1.0,';
const baca = (baris: string) => bacaCsv(`${HEADER}\n${baris}\n`);
const satu = (jumlah: string, jam = '10:00') => baca(`BK-1,2026-11-02,${jam},M1,AMBIL,${jumlah},`).bon[0]!;

test('satu baris lengkap', () => {
  assert.deepEqual(baca('BK-0424,2026-11-03,02:52,M2,AMBIL,0.764,lembur'), {
    bon: [
      {
        noBukti: 'BK-0424',
        tanggal: '2026-11-03',
        jam: '02:52',
        mesin: 'M2',
        jenis: 'AMBIL',
        jumlahKg: 764,
        keterangan: 'lembur',
      },
    ],
    tidakTerbaca: [],
  });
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
  assert.deepEqual(bacaCsv(isi).bon, [
    { noBukti: 'BK-9', tanggal: '2026-11-02', jam: '07:00', mesin: 'M4', jenis: 'RETUR', jumlahKg: 961, keterangan: '' },
  ]);
});

test('koma di dalam tanda kutip tidak memecah kolom', () => {
  assert.equal(baca('BK-1,2026-11-02,10:00,M1,AMBIL,1.0,"lembur, ganti dies"').bon[0]!.keterangan, 'lembur, ganti dies');
});

test('tanda kutip sebagai satuan inci tetap terbaca', () => {
  assert.equal(baca('BK-1,2026-11-02,10:00,M1,AMBIL,1.0,ganti dies 2"').bon[0]!.keterangan, 'ganti dies 2"');
});

test('Enter di dalam keterangan (Alt+Enter di Excel) tetap terbaca', () => {
  const { bon, tidakTerbaca } = bacaCsv(`${HEADER}\r\nBK-1,2026-11-02,10:00,M1,AMBIL,1.0,"ganti dies, cek oli\nlembur"\r\n`);
  assert.deepEqual(tidakTerbaca, []);
  assert.equal(bon[0]!.keterangan, 'ganti dies, cek oli\nlembur');
});

test('baris kosong sisa Excel dilewati', () => {
  const { bon, tidakTerbaca } = baca(`${BAIK}\n,,,,,,\n\n,,,,,,`);
  assert.equal(bon.length, 1);
  assert.deepEqual(tidakTerbaca, []);
});

test('kolom kurang di header menggagalkan file', () => {
  assert.throws(() => bacaCsv('no_bukti,tanggal\nBK-1,2026-11-02\n'), /Kolom tidak ditemukan: jam/);
});

test('file kosong ditolak', () => {
  assert.throws(() => bacaCsv(''), /kosong/);
});

test('tanda kutip yang tidak pernah ditutup menggagalkan file', () => {
  assert.throws(() => baca('BK-1,2026-11-02,10:00,M1,AMBIL,1.0,"lembur'), /Quote Not Closed/);
});

test('satu baris rusak dilewati dan dilaporkan, baris lain tetap terbaca', () => {
  const kasus: [string, RegExp][] = [
    [',2026-11-02,10:00,M1,AMBIL,1.0,', /no_bukti kosong/],
    ['BK-1,2026-02-31,10:00,M1,AMBIL,1.0,', /tanggal/],
    ['BK-1,02/11/2026,10:00,M1,AMBIL,1.0,', /tanggal/],
    ['BK-1,2026-11-02,25:00,M1,AMBIL,1.0,', /jam/],
    ['BK-1,2026-11-02,07.00,M1,AMBIL,1.0,', /jam "07.00"/],
    ['BK-1,2026-11-02,10:00,,AMBIL,1.0,', /mesin kosong/],
    ['BK-1,2026-11-02,10:00,M1,PINJAM,1.0,', /jenis/],
    ['BK-1,2026-11-02,10:00,M1,AMBIL,abc,', /jumlah/],
    ['BK-1,2026-11-02,10:00,M1,AMBIL,,', /jumlah/],
    ['BK-1,2026-11-02,10:00,M1,AMBIL,-1.0,', /jumlah/],
    ['BK-1,2026-11-02,10:00,M1,AMBIL,1.2345,', /jumlah/],
    ['BK-1,2026-11-02,10:00,M1,AMBIL,1.0', /ada 6 kolom, seharusnya 7/],
    ['BK-1,2026-11-02,10:00,M1,AMBIL,1.0,lembur,ganti dies', /ada 8 kolom, seharusnya 7/],
  ];
  for (const [rusak, alasan] of kasus) {
    const { bon, tidakTerbaca } = baca(`${BAIK}\n${rusak}\n${BAIK}`);
    assert.equal(bon.length, 2, rusak);
    assert.equal(tidakTerbaca.length, 1, rusak);
    assert.equal(tidakTerbaca[0]!.baris, 3, rusak);
    assert.match(tidakTerbaca[0]!.alasan, alasan, rusak);
  }
});

test('tanda kutip nyasar yang menelan baris lain ikut dilaporkan', () => {
  const { bon, tidakTerbaca } = baca(
    [
      BAIK,
      'BK-1,2026-11-02,10:00,M1,AMBIL,1.0,"lembur',
      'BK-2,2026-11-02,11:00,M1,AMBIL,1.0,',
      'BK-3,2026-11-02,12:00,M1,AMBIL,1.0,selesai"',
      BAIK,
    ].join('\n'),
  );
  assert.equal(bon.length, 2);
  assert.deepEqual(tidakTerbaca, [{ baris: 3, alasan: 'ada tanda kutip (") yang menggabungkan baris 3 sampai 5' }]);
});

test('kalau tidak ada satu pun baris yang terbaca, file ditolak', () => {
  assert.throws(() => baca('BK-1,2026-11-02,10:00,M1,AMBIL,abc,'), /Tidak ada satu pun baris yang terbaca. Baris 2: jumlah/);
});
