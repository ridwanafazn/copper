import { useState } from 'react';
import { seninDari } from '../core/rekap.ts';
import type { Laporan } from '../server/app.ts';
import { jam, kaliMuncul, rentangMinggu, tanggal, ton } from './format.ts';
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
type Tab = 'dihitung' | 'tidak';

const PER_HALAMAN = 10;
const judulKolom = 'px-4 py-3 text-xs font-medium tracking-wide text-redup uppercase';
const sel = 'px-4 py-3 whitespace-nowrap';
const chip =
  'inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-sm transition-[color,background-color,border-color,transform] duration-150 enabled:active:translate-y-px disabled:opacity-40 sm:min-h-9';
const chipAktif = 'border-tinta bg-tinta text-white';
const chipPasif = 'border-garis bg-kertas enabled:hover:border-tinta';

export function DaftarBon({ data, periode }: { data: Laporan; periode: string }) {
  const semuaTidak = [
    ...data.tidakDihitung,
    ...data.tidakTerbaca.map((t) => ({ alasan: 'tidak terbaca' as const, bon: null, baris: t.baris, pesan: t.alasan })),
  ];
  const kali = kaliMuncul(data.tidakDihitung);

  // Yang tidak dihitung dibuka duluan, supaya label merah "mohon dicek" tidak tersembunyi di balik tab.
  const [tab, setTab] = useState<Tab>(semuaTidak.length > 0 ? 'tidak' : 'dihitung');
  const [pilihanAlasan, setPilihanAlasan] = useState<Alasan | null>(null);
  const [pilihanMesin, setPilihanMesin] = useState<string | null>(null);
  const [minggu, setMinggu] = useState(''); // '' = semua minggu
  const [halaman, setHalaman] = useState(1);

  const alasan = semuaTidak.some((s) => s.alasan === pilihanAlasan) ? pilihanAlasan : null;
  const tidak = alasan ? semuaTidak.filter((s) => s.alasan === alasan) : semuaTidak;

  const daftarMinggu = [...new Set(data.dihitung.map((d) => d.mingguMulai))].sort();
  const daftarMesin = [...new Set(data.dihitung.map((d) => d.bon.mesin))].sort();
  const diMinggu = minggu ? data.dihitung.filter((d) => d.mingguMulai === minggu) : data.dihitung;
  // Setelah ganti minggu, mesin yang tadi dipilih bisa saja tidak punya bon: kembali ke Semua.
  const mesin = diMinggu.some((d) => d.bon.mesin === pilihanMesin) ? pilihanMesin : null;
  const dihitung = mesin ? diMinggu.filter((d) => d.bon.mesin === mesin) : diMinggu;
  const totalKg = dihitung.reduce((n, d) => n + (d.bon.jenis === 'RETUR' ? -d.bon.jumlahKg : d.bon.jumlahKg), 0);

  const baris = tab === 'dihitung' ? dihitung.map((d) => ({ ...d, alasan: null })) : tidak;
  const jumlahHalaman = Math.max(1, Math.ceil(baris.length / PER_HALAMAN));
  const ini = Math.min(halaman, jumlahHalaman);
  const awal = (ini - 1) * PER_HALAMAN;
  const tampil = baris.slice(awal, awal + PER_HALAMAN);

  const tombolTab = (nilai: Tab, label: string, jumlah: number) => (
    <button
      type="button"
      aria-pressed={tab === nilai}
      onClick={() => {
        setTab(nilai);
        setHalaman(1);
      }}
      className={`-mb-px inline-flex min-h-11 items-center gap-1.5 border-b-2 text-sm font-medium transition-colors duration-150 ${tab === nilai ? 'border-tinta text-tinta' : 'border-transparent text-redup hover:text-tinta'}`}
    >
      {label} <span className="tabular-nums">({jumlah})</span>
    </button>
  );

  const saring = (label: string, jumlah: number, aktif: boolean, pilih: () => void) => (
    <button
      key={label}
      type="button"
      aria-pressed={aktif}
      disabled={jumlah === 0}
      onClick={() => {
        pilih();
        setHalaman(1);
      }}
      className={`${chip} ${aktif ? chipAktif : chipPasif}`}
    >
      {label} <span className="tabular-nums">({jumlah})</span>
    </button>
  );

  return (
    <section className={`${kartu} overflow-hidden`}>
      <div className="border-b border-garis px-5 pt-4">
        <h2 className="font-semibold">Daftar bon</h2>
        <div role="group" aria-label="Pilih daftar" className="mt-1 flex gap-6">
          {tombolTab('dihitung', 'Dihitung', data.dihitung.length)}
          {tombolTab('tidak', 'Tidak dihitung', semuaTidak.length)}
        </div>
      </div>

      <div className={`px-5 py-4 ${baris.length > 0 ? 'border-b border-garis' : ''}`}>
        {tab === 'dihitung' ? (
          data.dihitung.length === 0 ? (
            <p className="text-sm text-redup">Tidak ada bon yang dihitung di {periode || 'file ini'}.</p>
          ) : (
            <>
              <div className="relative sm:w-64">
                <select
                  aria-label="Pilih minggu"
                  value={minggu}
                  onChange={(e) => {
                    setMinggu(e.target.value);
                    setHalaman(1);
                  }}
                  className="h-11 w-full appearance-none rounded-lg border border-garis bg-kertas pr-10 pl-3 text-sm font-medium shadow-tombol transition-colors duration-150 hover:border-tinta"
                >
                  <option value="">Semua minggu</option>
                  {daftarMinggu.map((m) => (
                    <option key={m} value={m}>
                      {rentangMinggu(m)}
                    </option>
                  ))}
                </select>
                <Ikon nama="bawah" className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-redup" />
              </div>
              <div role="group" aria-label="Saring menurut mesin" className="mt-3 flex flex-wrap gap-2">
                {saring('Semua', diMinggu.length, mesin === null, () => setPilihanMesin(null))}
                {daftarMesin.map((m) => saring(m, diMinggu.filter((d) => d.bon.mesin === m).length, mesin === m, () => setPilihanMesin(m)))}
              </div>
              <p aria-live="polite" className="mt-3 text-sm text-redup tabular-nums">
                {dihitung.length} bon, jumlahnya <span className="font-semibold text-tinta">{ton(totalKg)} ton</span>
              </p>
            </>
          )
        ) : semuaTidak.length === 0 ? (
          <p className="text-sm text-redup">Semua bon di {periode || 'file ini'} ikut dihitung.</p>
        ) : (
          <>
            <div role="group" aria-label="Saring menurut alasan" className="flex flex-wrap gap-2">
              {saring('Semua', semuaTidak.length, alasan === null, () => setPilihanAlasan(null))}
              {(Object.keys(ALASAN) as Alasan[]).map((a) => saring(ALASAN[a].label, semuaTidak.filter((s) => s.alasan === a).length, alasan === a, () => setPilihanAlasan(a)))}
            </div>
            {alasan && <p className="mt-3 text-sm text-pretty text-redup">{ALASAN[alasan].penjelasan}</p>}
          </>
        )}
      </div>

      {baris.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="bg-cekung">
                  <th scope="col" className={`${judulKolom} pl-5 text-left`}>{tab === 'dihitung' ? 'Masuk minggu' : 'Alasan'}</th>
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
                      {s.alasan === null ? (
                        <>
                          {rentangMinggu(s.mingguMulai)}
                          {seninDari(s.bon.tanggal) !== s.mingguMulai && (
                            <span className="block text-xs text-redup">sebelum jam {jam(data.batasShift3)}, ikut minggu lalu</span>
                          )}
                        </>
                      ) : (
                        <>
                          <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ${ALASAN[s.alasan].warna}`}>{ALASAN[s.alasan].label}</span>
                          {s.alasan === 'dobel' && <span className="ml-2 text-xs text-redup">muncul {kali.get(s.bon.noBukti)} kali</span>}
                        </>
                      )}
                    </td>
                    {s.bon ? (
                      <>
                        <td className={sel}>{s.bon.noBukti}</td>
                        <td className={sel}>{tanggal(s.bon.tanggal)}</td>
                        <td className={sel}>{jam(s.bon.jam)}</td>
                        <td className={sel}>{s.bon.mesin}</td>
                        <td className={sel}>{s.bon.jenis === 'RETUR' ? 'Retur' : 'Ambil'}</td>
                        {/* Di daftar yang dihitung, retur ditulis minus supaya kolomnya bisa dijumlah ke angka di tabel. */}
                        <td className={`${sel} text-right`}>{ton(s.alasan === null && s.bon.jenis === 'RETUR' ? -s.bon.jumlahKg : s.bon.jumlahKg)}</td>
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
                {awal + 1}–{awal + tampil.length} dari {baris.length}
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
