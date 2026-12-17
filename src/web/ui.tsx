export const kartu = 'rounded-xl border border-garis bg-kertas shadow-kartu';

const tombol =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-medium shadow-tombol transition-[color,background-color,border-color,box-shadow,transform] duration-150';

export const tombolUtama = `${tombol} shrink-0 cursor-pointer bg-aksen px-4 text-white hover:bg-aksen-kuat active:translate-y-px active:shadow-none has-disabled:cursor-wait has-disabled:opacity-70 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-aksen`;

export const tombolPolos = `${tombol} border border-garis bg-kertas px-3 enabled:hover:border-aksen enabled:hover:text-aksen-kuat enabled:active:translate-y-px enabled:active:bg-sorot enabled:active:shadow-none disabled:opacity-40 disabled:shadow-none sm:min-h-10`;

const JALUR = {
  unggah: 'M12 16V4m0 0-4 4m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  putar: 'M21 12a9 9 0 1 1-6.2-8.56',
  bawah: 'm6 9 6 6 6-6',
  kiri: 'm15 6-6 6 6 6',
  kanan: 'm9 6 6 6-6 6',
  centang: 'M20 6 9 17l-5-5',
  silang: 'M6 6l12 12M18 6 6 18',
  peringatan: 'M12 8v5m0 3.5h.01M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Z',
  kalender: 'M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
};

export function Ikon({ nama, className = 'size-5' }: { nama: keyof typeof JALUR; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={JALUR[nama]} />
    </svg>
  );
}
