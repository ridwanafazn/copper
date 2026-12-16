import { useEffect, useState } from 'react';
import type { Laporan } from '../server/app.ts';
import { DaftarTidakDihitung } from './DaftarTidakDihitung.tsx';
import { TabelRekap } from './TabelRekap.tsx';
import { jam, susunTabel, ton } from './format.ts';

async function minta(alamat: string, opsi?: RequestInit): Promise<Laporan> {
  const jawaban = await fetch(alamat, opsi);
  const isi = await jawaban.json();
  if (!jawaban.ok) throw new Error(isi.galat);
  return isi;
}

export function App() {
  const [data, setData] = useState<Laporan | null>(null);
  const [galat, setGalat] = useState('');
  const [pesan, setPesan] = useState('');
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    minta('/api/rekap').then(setData, (e: Error) => setGalat(`Data tidak bisa dimuat: ${e.message}`));
  }, []);

  async function unggah(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = ''; // supaya file yang sama bisa dipilih lagi
    if (!file) return;
    if (data?.jumlahBon && !confirm(`Data yang sekarang tampil akan diganti dengan isi ${file.name}. Lanjutkan?`)) return;

    setGalat('');
    setPesan('');
    setSibuk(true);
    try {
      setData(await minta('/api/unggah', { method: 'POST', headers: { 'Content-Type': 'text/csv' }, body: await file.text() }));
      setPesan(`${file.name} sudah masuk.`);
    } catch (e) {
      setGalat(`${file.name} tidak bisa dipakai, data tidak berubah. ${(e as Error).message}`);
    }
    setSibuk(false);
  }

  const tombol = (label: string) => (
    <label className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 active:bg-blue-800 has-disabled:cursor-wait has-disabled:opacity-60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-600">
      {sibuk ? 'Mengunggah…' : label}
      <input type="file" accept=".csv,text/csv" className="sr-only" disabled={sibuk} onChange={(e) => void unggah(e.currentTarget)} />
    </label>
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-balance text-slate-900">Rekap pemakaian bahan</h1>
          {data && (
            <p className="mt-1 text-sm text-slate-600">
              Shift 3: bon sebelum jam {jam(data.batasShift3)} dihitung ke hari sebelumnya.
            </p>
          )}
        </div>
        {!!data?.jumlahBon && tombol('Ganti file CSV')}
      </header>

      {galat && (
        <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {galat}
        </p>
      )}
      {pesan && (
        <p role="status" className="mt-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          {pesan}
        </p>
      )}

      {!data && !galat && <div className="mt-8 h-64 animate-pulse rounded-xl bg-slate-100" aria-label="Memuat data" />}

      {data?.jumlahBon === 0 && (
        <section className="mt-8 rounded-xl border border-slate-200 px-6 py-16 text-center">
          <h2 className="font-semibold text-slate-900">Belum ada data</h2>
          <p className="mx-auto mt-2 mb-6 max-w-md text-sm text-pretty text-slate-600">
            Pilih file CSV bon pemakaian bahan dari komputer ini. Rekap per mesin tiap minggu langsung muncul di sini.
          </p>
          {tombol('Pilih file CSV')}
        </section>
      )}

      {!!data?.jumlahBon && (
        <div className="mt-8 space-y-6">
          <Ringkasan data={data} />
          <TabelRekap rekap={data.rekap} />
          <DaftarTidakDihitung data={data} />
        </div>
      )}
    </main>
  );
}

function Ringkasan({ data }: { data: Laporan }) {
  const { baris, mesin, total } = susunTabel(data.rekap);
  const semuaBaris = data.jumlahBon + data.tidakTerbaca.length;
  const tidakDihitung = data.tidakDihitung.length + data.tidakTerbaca.length;

  return (
    <dl className="grid gap-3 sm:grid-cols-4">
      <Blok lebar="sm:col-span-2" label="Total pemakaian" nilai={`${ton(total)} ton`} catatan={`${baris.length} minggu, ${mesin.length} mesin`} />
      <Blok label="Bon dihitung" nilai={String(semuaBaris - tidakDihitung)} catatan={`dari ${semuaBaris} baris di file`} />
      <Blok label="Tidak dihitung" nilai={String(tidakDihitung)} catatan="alasannya ada di bawah" />
    </dl>
  );
}

function Blok({ label, nilai, catatan, lebar = '' }: { label: string; nilai: string; catatan: string; lebar?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 px-5 py-4 ${lebar}`}>
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">{nilai}</dd>
      <dd className="mt-1 text-xs text-slate-500">{catatan}</dd>
    </div>
  );
}
