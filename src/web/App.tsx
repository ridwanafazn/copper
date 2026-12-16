import { useEffect, useState } from 'react';
import type { Laporan } from '../server/app.ts';

export function App() {
  const [data, setData] = useState<Laporan | null>(null);
  const [galat, setGalat] = useState('');

  async function minta(alamat: string, opsi?: RequestInit) {
    setGalat('');
    try {
      const jawaban = await fetch(alamat, opsi);
      const isi = await jawaban.json();
      if (!jawaban.ok) throw new Error(isi.galat);
      setData(isi);
    } catch (e) {
      setGalat((e as Error).message);
    }
  }

  useEffect(() => {
    void minta('/api/rekap');
  }, []);

  async function unggah(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = ''; // supaya file yang sama bisa dipilih lagi
    if (!file) return;
    if (data?.jumlahBon && !confirm(`Data yang sekarang akan diganti dengan isi ${file.name}. Lanjut?`)) return;
    await minta('/api/unggah', { method: 'POST', headers: { 'Content-Type': 'text/csv' }, body: await file.text() });
  }

  return (
    <main>
      <input type="file" accept=".csv,text/csv" onChange={(e) => void unggah(e.currentTarget)} />
      {galat && <p role="alert">{galat}</p>}
      {data && <p>{data.jumlahBon} bon tersimpan</p>}
    </main>
  );
}
