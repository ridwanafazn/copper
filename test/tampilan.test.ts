import assert from 'node:assert/strict';
import { test } from 'node:test';
import { susunTabel, ton } from '../src/web/format.ts';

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
      { mingguMulai: '2026-11-02', mesin: 'M1', pemakaianKg: 1500 },
      { mingguMulai: '2026-11-02', mesin: 'M2', pemakaianKg: 0 },
      { mingguMulai: '2026-11-09', mesin: 'M2', pemakaianKg: 700 },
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
