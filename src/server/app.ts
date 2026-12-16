import type { DatabaseSync } from 'node:sqlite';
import express from 'express';
import { type TidakTerbaca, bacaCsv } from '../core/csv.ts';
import { muat, simpan } from '../core/db.ts';
import { type HasilRekap, BATAS_SHIFT3, hitungRekap } from '../core/rekap.ts';

export type Laporan = HasilRekap & {
  tidakTerbaca: TidakTerbaca[];
  jumlahBon: number;
  batasShift3: string;
};

// Rekap dihitung setiap kali diminta, dengan fungsi yang sama dengan npm run laporan.
function susun(db: DatabaseSync): Laporan {
  const { bon, tidakTerbaca } = muat(db);
  return { ...hitungRekap(bon), tidakTerbaca, jumlahBon: bon.length, batasShift3: BATAS_SHIFT3 };
}

export function buatApp(db: DatabaseSync) {
  const app = express();

  app.get('/api/rekap', (_req, res) => {
    res.json(susun(db));
  });

  // Batas bawaan express.text hanya 100 KB.
  app.post('/api/unggah', express.text({ type: 'text/csv', limit: '10mb' }), (req, res) => {
    if (typeof req.body !== 'string') {
      res.status(415).json({ galat: 'Kirim file sebagai text/csv' });
      return;
    }
    try {
      simpan(db, bacaCsv(req.body));
    } catch (galat) {
      res.status(400).json({ galat: (galat as Error).message });
      return;
    }
    res.json(susun(db));
  });

  return app;
}
