import { useState } from 'react';
import type { Laporan } from '../server/app.ts';
import { jam, kaliMuncul, tanggal, ton } from './format.ts';
import { Ikon, kartu, tombolPolos } from './ui.tsx';

// Warna hanya untuk yang perlu ditindak. Dobel dan trial memang sengaja tidak dihitung.
const netral = 'bg-sorot text-tinta';
const merah = 'bg-[#f9e7e5] text-[#8f1d1d]';
const ALASAN = {
  dobel: { label: 'Dobel', warna: netral, penjelasan: 'Bon yang persis sama tercatat lebih dari sekali. Yang pertama tetap dihitung.' },
  trial: { label: 'Trial', warna: netral, penjelasan: 'Keterangannya bertuliskan TRIAL.' },
  'nomor sama, isi beda': { label: 'Nomor sama, isi beda', warna: merah, penjelasan: 'Nomor bonnya sudah dipakai bon lain dengan isi berbeda. Hanya yang pertama dihitung, mohon dicek.' },
  'tidak terbaca': { label: 'Tidak terbaca', warna: merah, penjelasan: 'Ada isian yang salah di baris ini. Perbaiki di file, lalu unggah lagi.' },
};
type Alasan = keyof typeof ALASAN;

const PER_HALAMAN = 10;
const judulKolom = 'px-4 py-3 text-xs font-medium tracking-wide text-redup uppercase';
const sel = 'px-4 py-3 whitespace-nowrap';
const chip =
  'inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-sm transition-[color,background-color,border-color,transform] duration-150 enabled:active:translate-y-px disabled:opacity-40 sm:min-h-9';
const chipAktif = 'border-tinta bg-tinta text-white';
const chipPasif = 'border-garis bg-kertas enabled:hover:border-tinta';

export function DaftarTidakDihitung({ data, periode }: { data: Laporan; periode: string }) {
  const [pilihan, setPilihan] = useState<Alasan | null>(null);
  const [halaman, setHalaman] = useState(1);

  const semua = [
    ...data.tidakDihitung,
    ...data.tidakTerbaca.map((t) => ({ alasan: 'tidak terbaca' as const, bon: null, baris: t.baris, pesan: t.alasan })),
  ];
  const kali = kaliMuncul(data.tidakDihitung);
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
      className={`${chip} ${filter === alasan ? chipAktif : chipPasif}`}
    >
      {label} <span className="tabular-nums">({jumlah})</span>
    </button>
  );

  return (
    <section className={`${kartu} overflow-hidden`}>
      <div className="border-b border-garis px-5 py-4">
        <h2 className="font-semibold">Bon yang tidak dihitung</h2>
        {semua.length === 0 ? (
          <p className="mt-0.5 text-sm text-redup">Semua bon di {periode || 'file ini'} ikut dihitung.</p>
        ) : (
          <>
            <div role="group" aria-label="Saring menurut alasan" className="mt-3 flex flex-wrap gap-2">
              {saring(null, 'Semua', semua.length)}
              {(Object.keys(ALASAN) as Alasan[]).map((a) => saring(a, ALASAN[a].label, semua.filter((s) => s.alasan === a).length))}
            </div>
            {filter && <p className="mt-3 text-sm text-pretty text-redup">{ALASAN[filter].penjelasan}</p>}
          </>
        )}
      </div>

      {semua.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="bg-cekung">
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
                  <tr key={awal + i} className="border-t border-garis transition-colors hover:bg-sorot">
                    <td className={`${sel} pl-5`}>
                      <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ${ALASAN[s.alasan].warna}`}>{ALASAN[s.alasan].label}</span>
                      {s.bon && s.alasan === 'dobel' && <span className="ml-2 text-xs text-redup">muncul {kali.get(s.bon.noBukti)} kali</span>}
                    </td>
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
                      <td colSpan={7} className="min-w-64 py-3 pr-5 pl-4">
                        Baris {s.baris} di file: {s.pesan}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {jumlahHalaman > 1 && (
            <nav aria-label="Halaman" className="flex flex-col gap-3 border-t border-garis px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-redup tabular-nums">
                {awal + 1}–{awal + tampil.length} dari {cocok.length}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <button type="button" className={tombolPolos} disabled={ini === 1} onClick={() => setHalaman(ini - 1)}>
                  <Ikon nama="kiri" className="size-4" />
                  Sebelumnya
                </button>
                <button type="button" className={tombolPolos} disabled={ini === jumlahHalaman} onClick={() => setHalaman(ini + 1)}>
                  Berikutnya
                  <Ikon nama="kanan" className="size-4" />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
