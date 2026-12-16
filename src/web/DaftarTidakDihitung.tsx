import { useState } from 'react';
import type { Laporan } from '../server/app.ts';
import { jam, tanggal, ton } from './format.ts';

const ALASAN = {
  dobel: { label: 'Dobel', penjelasan: 'Bon yang persis sama tercatat lebih dari sekali. Yang pertama tetap dihitung.' },
  trial: { label: 'Trial', penjelasan: 'Keterangannya bertuliskan TRIAL.' },
  'nomor sama, isi beda': { label: 'Nomor sama, isi beda', penjelasan: 'Nomor bonnya sudah dipakai bon lain dengan isi berbeda. Hanya yang pertama dihitung, mohon dicek.' },
  'tidak terbaca': { label: 'Tidak terbaca', penjelasan: 'Ada isian yang salah di baris ini. Perbaiki di file, lalu unggah lagi.' },
};
type Alasan = keyof typeof ALASAN;

const PER_HALAMAN = 10;
const judulKolom = 'px-4 py-3 text-xs font-medium tracking-wide text-slate-500 uppercase';
const sel = 'px-4 py-3 whitespace-nowrap';
const tombol =
  'rounded-lg border px-3 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40';
const polos = 'border-slate-200 text-slate-700 enabled:hover:bg-slate-50';

export function DaftarTidakDihitung({ data }: { data: Laporan }) {
  const [pilihan, setPilihan] = useState<Alasan | null>(null);
  const [halaman, setHalaman] = useState(1);

  const semua = [
    ...data.tidakDihitung,
    ...data.tidakTerbaca.map((t) => ({ alasan: 'tidak terbaca' as const, bon: null, baris: t.baris, pesan: t.alasan })),
  ];
  // Setelah ganti file, alasan yang tadi dipilih bisa saja sudah tidak ada: kembali ke Semua.
  const filter = semua.some((s) => s.alasan === pilihan) ? pilihan : null;
  const cocok = filter ? semua.filter((s) => s.alasan === filter) : semua;
  const jumlahHalaman = Math.max(1, Math.ceil(cocok.length / PER_HALAMAN));
  const ini = Math.min(halaman, jumlahHalaman);
  const awal = (ini - 1) * PER_HALAMAN;
  const tampil = cocok.slice(awal, awal + PER_HALAMAN);

  function pilih(alasan: Alasan | null) {
    setPilihan(alasan);
    setHalaman(1);
  }

  const saring = (alasan: Alasan | null, label: string, jumlah: number) => (
    <button
      key={label}
      type="button"
      aria-pressed={filter === alasan}
      disabled={jumlah === 0}
      onClick={() => pilih(alasan)}
      className={`${tombol} ${filter === alasan ? 'border-blue-600 bg-blue-50 text-blue-800' : polos}`}
    >
      {label} <span className="tabular-nums">({jumlah})</span>
    </button>
  );

  return (
    <section className="rounded-xl border border-slate-200">
      <div className="border-b border-slate-200 px-5 py-4">
        <h2 className="font-semibold text-slate-900">Bon yang tidak dihitung</h2>
        {semua.length === 0 ? (
          <p className="mt-0.5 text-sm text-slate-600">Semua bon di file ini ikut dihitung.</p>
        ) : (
          <>
            <div role="group" aria-label="Saring menurut alasan" className="mt-3 flex flex-wrap gap-2">
              {saring(null, 'Semua', semua.length)}
              {(Object.keys(ALASAN) as Alasan[]).map((a) => saring(a, ALASAN[a].label, semua.filter((s) => s.alasan === a).length))}
            </div>
            {filter && <p className="mt-3 text-sm text-slate-600">{ALASAN[filter].penjelasan}</p>}
          </>
        )}
      </div>

      {semua.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr>
                  <th scope="col" className={`${judulKolom} pl-5 text-left`}>Alasan</th>
                  <th scope="col" className={`${judulKolom} text-left`}>No. bon</th>
                  <th scope="col" className={`${judulKolom} text-left`}>Tanggal</th>
                  <th scope="col" className={`${judulKolom} text-left`}>Jam</th>
                  <th scope="col" className={`${judulKolom} text-left`}>Mesin</th>
                  <th scope="col" className={`${judulKolom} text-left`}>Jenis</th>
                  <th scope="col" className={`${judulKolom} text-right`}>Ton</th>
                  <th scope="col" className={`${judulKolom} pr-5 text-left`}>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {tampil.map((s, i) => (
                  <tr key={awal + i} className="border-t border-slate-100 text-slate-900">
                    <td className={`${sel} pl-5`}>{ALASAN[s.alasan].label}</td>
                    {s.bon ? (
                      <>
                        <td className={sel}>{s.bon.noBukti}</td>
                        <td className={sel}>{tanggal(s.bon.tanggal)}</td>
                        <td className={sel}>{jam(s.bon.jam)}</td>
                        <td className={sel}>{s.bon.mesin}</td>
                        <td className={sel}>{s.bon.jenis === 'RETUR' ? 'Retur' : 'Ambil'}</td>
                        <td className={`${sel} text-right`}>{ton(s.bon.jumlahKg)}</td>
                        <td className="min-w-32 py-3 pr-5 pl-4">{s.bon.keterangan}</td>
                      </>
                    ) : (
                      <td colSpan={7} className="py-3 pr-5 pl-4">
                        Baris {s.baris} di file: {s.pesan}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {jumlahHalaman > 1 && (
            <nav aria-label="Halaman" className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-3">
              <p className="text-sm text-slate-600 tabular-nums">
                {awal + 1}–{awal + tampil.length} dari {cocok.length}
              </p>
              <div className="flex gap-2">
                <button type="button" className={`${tombol} ${polos}`} disabled={ini === 1} onClick={() => setHalaman(ini - 1)}>
                  Sebelumnya
                </button>
                <button type="button" className={`${tombol} ${polos}`} disabled={ini === jumlahHalaman} onClick={() => setHalaman(ini + 1)}>
                  Berikutnya
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
