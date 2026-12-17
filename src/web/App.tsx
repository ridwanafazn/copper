import { useEffect, useState } from 'react';
import type { Laporan } from '../server/app.ts';
import { DaftarBon } from './DaftarBon.tsx';
import { TabelRekap } from './TabelRekap.tsx';
import { jam, namaBulan, pilihanBulan, saringBulan, susunTabel, ton } from './format.ts';
import { Ikon, kartu, tombolPolos, tombolUtama } from './ui.tsx';

async function minta(alamat: string, opsi?: RequestInit): Promise<Laporan> {
  const jawaban = await fetch(alamat, opsi);
  const isi = await jawaban.json();
  if (!jawaban.ok) throw new Error(isi.galat);
  return isi;
}

export function App() {
  const [data, setData] = useState<Laporan | null>(null);
  const [bulan, setBulan] = useState(''); // '' = semua bulan
  const [galat, setGalat] = useState('');
  const [pesan, setPesan] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [unggahanKe, setUnggahanKe] = useState(0);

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
      setBulan('');
      setUnggahanKe((n) => n + 1);
      setPesan(`${file.name} sudah masuk.`);
    } catch (e) {
      setGalat(`${file.name} tidak bisa dipakai, data tidak berubah. ${(e as Error).message}`);
    }
    setSibuk(false);
  }

  const tombol = (label: string) => (
    <label className={tombolUtama}>
      <Ikon nama={sibuk ? 'putar' : 'unggah'} className={sibuk ? 'size-5 animate-spin motion-reduce:animate-none' : 'size-5'} />
      {sibuk ? 'Mengunggah…' : label}
      <input type="file" accept=".csv,text/csv" className="sr-only" disabled={sibuk} onChange={(e) => void unggah(e.currentTarget)} />
    </label>
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-balance">Rekap pemakaian bahan</h1>
          {data && (
            <p className="mt-1.5 text-sm text-pretty text-redup">
              Shift 3: bon sebelum jam {jam(data.batasShift3)} dihitung ke hari sebelumnya.
            </p>
          )}
        </div>
        {!!data?.jumlahBon && (
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <select
                aria-label="Pilih bulan"
                value={bulan}
                onChange={(e) => setBulan(e.target.value)}
                className="h-11 w-full appearance-none rounded-lg border border-garis bg-kertas pr-10 pl-3 text-sm font-medium shadow-tombol transition-colors duration-150 hover:border-tinta sm:w-64"
              >
                <option value="">Semua bulan</option>
                {pilihanBulan(data).map((p) => (
                  <option key={p.nilai} value={p.nilai}>
                    {namaBulan(p.nilai)}
                    {p.ada ? '' : ' (tidak ada bon)'}
                  </option>
                ))}
              </select>
              <Ikon nama="bawah" className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-redup" />
            </div>
            {tombol('Ganti file CSV')}
          </div>
        )}
      </header>

      {galat && (
        <div role="alert" className="mt-6 flex items-start gap-3 rounded-lg border border-[#ecc9c5] bg-[#fbefee] px-4 py-3 text-sm text-[#8f1d1d]">
          <Ikon nama="peringatan" className="size-5 shrink-0" />
          <p className="min-w-0 break-words">{galat}</p>
        </div>
      )}
      {pesan && (
        <div role="status" className="mt-6 flex items-center gap-3 rounded-lg border border-[#cddfd0] bg-[#eef4ee] py-1 pr-1 pl-4 text-sm text-[#24512e]">
          <Ikon nama="centang" className="size-5 shrink-0" />
          <p className="min-w-0 flex-1 break-words">{pesan}</p>
          <button type="button" aria-label="Tutup pesan" onClick={() => setPesan('')} className="grid size-11 shrink-0 place-items-center rounded-md transition-colors hover:bg-black/5 active:bg-black/10">
            <Ikon nama="silang" className="size-4" />
          </button>
        </div>
      )}

      {!data && !galat && (
        <div role="status" aria-label="Memuat data" className="mt-8 space-y-6">
          <div className="h-28 animate-pulse rounded-xl bg-kertas motion-reduce:animate-none" />
          <div className="h-64 animate-pulse rounded-xl bg-kertas motion-reduce:animate-none" />
        </div>
      )}

      {data?.jumlahBon === 0 && (
        <section className={`${kartu} mt-8 px-6 py-16 text-center`}>
          <h2 className="font-semibold">Belum ada data</h2>
          <p className="mx-auto mt-2 mb-6 max-w-md text-sm text-pretty text-redup">
            Pilih file CSV bon pemakaian bahan dari komputer ini. Rekap per mesin tiap minggu langsung muncul di sini.
          </p>
          {tombol('Pilih file CSV')}
        </section>
      )}

      {!!data?.jumlahBon && <Isi key={unggahanKe} data={data} bulan={bulan} semuaBulan={() => setBulan('')} />}
    </main>
  );
}

function Isi({ data, bulan, semuaBulan }: { data: Laporan; bulan: string; semuaBulan: () => void }) {
  const tampil = saringBulan(data, bulan);
  const periode = bulan ? namaBulan(bulan) : '';

  if (bulan && tampil.rekap.length === 0 && tampil.tidakDihitung.length === 0) {
    return (
      <section className={`${kartu} mt-8 px-6 py-16 text-center`}>
        <Ikon nama="kalender" className="mx-auto size-10 text-redup" />
        <h2 className="mt-4 font-semibold">Tidak ada bon di {periode}</h2>
        <p className="mx-auto mt-2 mb-6 max-w-md text-sm text-pretty text-redup">
          File yang sedang dipakai tidak punya bon untuk bulan ini. Pilih bulan lain, atau ganti dengan file yang memuat {periode}.
        </p>
        <button type="button" className={tombolPolos} onClick={semuaBulan}>
          Tampilkan semua bulan
        </button>
      </section>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      <Ringkasan data={tampil} periode={periode} />
      {bulan && data.tidakTerbaca.length > 0 && (
        <p className="text-sm text-pretty text-redup">
          Ada {data.tidakTerbaca.length} baris di file yang tidak terbaca. Baris itu tidak punya tanggal, jadi hanya tampil di Semua bulan.
        </p>
      )}
      {tampil.rekap.length > 0 && <TabelRekap rekap={tampil.rekap} bulanan={!!bulan} />}
      {/* key: ganti bulan mengembalikan tab, filter, dan halaman ke awal */}
      <DaftarBon key={bulan} data={tampil} periode={periode} />
    </div>
  );
}

function Ringkasan({ data, periode }: { data: Laporan; periode: string }) {
  const { baris, mesin, total } = susunTabel(data.rekap);
  const dihitung = data.rekap.reduce((n, r) => n + r.jumlahBon, 0);
  const tidakDihitung = data.tidakDihitung.length + data.tidakTerbaca.length;
  const semua = dihitung + tidakDihitung;

  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Blok lebar="col-span-2" label="Total pemakaian" nilai={ton(total)} satuan="ton" catatan={`${baris.length} minggu, ${mesin.length} mesin`} />
      <Blok label="Bon dihitung" nilai={String(dihitung)} catatan={periode ? `dari ${semua} bon di ${periode}` : `dari ${semua} baris di file`} />
      <Blok label="Tidak dihitung" nilai={String(tidakDihitung)} catatan={tidakDihitung ? 'alasannya ada di bawah' : 'semua ikut dihitung'} />
    </dl>
  );
}

function Blok({ label, nilai, satuan, catatan, lebar = '' }: { label: string; nilai: string; satuan?: string; catatan: string; lebar?: string }) {
  return (
    <div className={`${kartu} px-4 py-4 sm:px-5 ${lebar}`}>
      <dt className="text-sm text-redup">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
        {nilai}
        {satuan && <span className="text-base font-medium tracking-normal text-redup"> {satuan}</span>}
      </dd>
      <dd className="mt-1 text-xs text-pretty text-redup">{catatan}</dd>
    </div>
  );
}
