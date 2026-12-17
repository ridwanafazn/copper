import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hitungRekap } from '../src/core/rekap.ts';
import { kaliMuncul, pilihanBulan, saringBulan, susunTabel, ton } from '../src/web/format.ts';

test('bon dobel: dihitung sekali berapa kali pun munculnya, dan jumlah munculnya benar', () => {
  const bon = (noBukti: string, jumlahKg = 1000) =>
    ({ noBukti, tanggal: '2026-11-03', jam: '10:00', mesin: 'M1', jenis: 'AMBIL' as const, jumlahKg, keterangan: '' });
  const hasil = hitungRekap([bon('A'), bon('A'), bon('A'), bon('B'), bon('B'), bon('C'), bon('C', 900)]);

  assert.deepEqual(hasil.rekap.map((r) => [r.jumlahBon, r.pemakaianKg]), [[3, 3000]], 'A, B, C masing-masing sekali');
  assert.deepEqual([...kaliMuncul(hasil.tidakDihitung)], [['A', 3], ['B', 2]], 'C nomornya sama tapi isinya beda, bukan dobel');
});

test('angka di web memakai koma desimal', () => {
  assert.equal(ton(28731), '28,731');
  assert.equal(ton(456676), '456,676');
  assert.equal(ton(1234567), '1.234,567');
  assert.equal(ton(0), '0,000');
  assert.equal(ton(-231), '-0,231');
});

test('tabel: sel tanpa bon dibedakan dari sel yang hasilnya 0, dan totalnya benar', () => {
  assert.deepEqual(
    susunTabel([
      { mingguMulai: '2026-11-02', mesin: 'M1', pemakaianKg: 1500, jumlahBon: 2 },
      { mingguMulai: '2026-11-02', mesin: 'M2', pemakaianKg: 0, jumlahBon: 2 },
      { mingguMulai: '2026-11-09', mesin: 'M2', pemakaianKg: 700, jumlahBon: 1 },
    ]),
    {
      mesin: ['M1', 'M2'],
      baris: [
        { mingguMulai: '2026-11-02', sel: [1500, 0], total: 1500 },
        { mingguMulai: '2026-11-09', sel: [undefined, 700], total: 700 },
      ],
      totalMesin: [1500, 700],
      total: 2200,
    },
  );
});

test('filter bulan: satu minggu utuh masuk ke bulan hari Seninnya', () => {
  const bon = (noBukti: string, tanggal: string, jam: string, keterangan = '') =>
    ({ noBukti, tanggal, jam, mesin: 'M1', jenis: 'AMBIL' as const, jumlahKg: 1000, keterangan });
  const data = {
    ...hitungRekap([
      bon('A', '2026-12-01', '10:00'), // Selasa 1 Des, minggunya mulai Senin 30 Nov
      bon('B', '2026-12-02', '10:00', 'TRIAL'), // minggu yang sama, tidak dihitung
      bon('C', '2026-12-07', '06:30'), // Senin pagi sebelum 07.00, masih minggu 30 Nov
      bon('D', '2026-12-07', '08:00'), // minggu 7 Des
    ]),
    tidakTerbaca: [{ baris: 9, alasan: 'jam kosong' }],
    jumlahBon: 4,
    batasShift3: '07:00',
  };

  const november = saringBulan(data, '2026-11');
  assert.deepEqual(november.rekap, [{ mingguMulai: '2026-11-30', mesin: 'M1', pemakaianKg: 2000, jumlahBon: 2 }]);
  assert.deepEqual(november.dihitung.map((d) => d.bon.noBukti), ['A', 'C']);
  assert.deepEqual(november.tidakDihitung.map((t) => t.bon.noBukti), ['B']);
  assert.deepEqual(november.tidakTerbaca, []);

  assert.deepEqual(saringBulan(data, '2026-12').rekap.map((r) => r.mingguMulai), ['2026-12-07']);
  assert.deepEqual(saringBulan(data, '2026-10').rekap, []);
  assert.equal(saringBulan(data, ''), data);

  const pilihan = pilihanBulan(data);
  assert.equal(pilihan.length, 12, 'dua belas bulan di 2026');
  assert.deepEqual(pilihan.filter((p) => p.ada).map((p) => p.nilai), ['2026-11', '2026-12']);
});
