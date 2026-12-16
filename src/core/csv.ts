import { parse } from 'csv-parse/sync';

export type Bon = {
  noBukti: string;
  tanggal: string; // YYYY-MM-DD
  jam: string; // HH:MM, selalu dua digit
  mesin: string;
  jenis: 'AMBIL' | 'RETUR';
  jumlahKg: number; // selalu bilangan bulat
  keterangan: string;
};

const KOLOM = ['no_bukti', 'tanggal', 'jam', 'mesin', 'jenis', 'jumlah', 'keterangan'];

type BarisMentah = { record: Record<string, string>; info: { lines: number } };

export function bacaCsv(isi: string): Bon[] {
  if (!isi.trim()) throw new Error('File CSV kosong');

  const baris = parse(isi, {
    bom: true,
    trim: true,
    skip_empty_lines: true,
    skip_records_with_empty_values: true, // Excel suka menyisakan baris ",,,,,,"
    info: true,
    columns: (header: string[]) => {
      const nama = header.map((h) => h.trim().toLowerCase());
      const kurang = KOLOM.filter((k) => !nama.includes(k));
      if (kurang.length > 0) throw new Error(`Kolom tidak ditemukan: ${kurang.join(', ')}`);
      return nama;
    },
  }) as unknown as BarisMentah[];

  const hasil: Bon[] = [];
  const masalah: string[] = [];

  for (const { record: r, info } of baris) {
    const jam = keJam(r.jam!);
    const jenis = r.jenis!.toUpperCase();
    const jumlahKg = keKg(r.jumlah!);
    const salah: string[] = [];

    if (!r.no_bukti) salah.push('no_bukti kosong');
    if (!tanggalValid(r.tanggal!)) salah.push(`tanggal "${r.tanggal}" bukan YYYY-MM-DD yang valid`);
    if (jam === null) salah.push(`jam "${r.jam}" bukan HH:MM yang valid`);
    if (!r.mesin) salah.push('mesin kosong');
    if (jenis !== 'AMBIL' && jenis !== 'RETUR') salah.push(`jenis "${r.jenis}" bukan AMBIL atau RETUR`);
    if (jumlahKg === null) salah.push(`jumlah "${r.jumlah}" harus kg bulat (961) atau ton dengan maksimal 3 desimal (0.764)`);

    if (salah.length > 0) {
      masalah.push(`Baris ${info.lines}: ${salah.join('; ')}`);
      continue;
    }

    hasil.push({
      noBukti: r.no_bukti!,
      tanggal: r.tanggal!,
      jam: jam!,
      mesin: r.mesin!.toUpperCase(),
      jenis: jenis as Bon['jenis'],
      jumlahKg: jumlahKg!,
      keterangan: r.keterangan!,
    });
  }

  // Satu baris rusak membatalkan semuanya: rekap yang diam-diam kurang lebih berbahaya daripada error.
  if (masalah.length > 0) throw new Error(masalah.join('\n'));
  return hasil;
}

// Ada titik berarti ton, tanpa titik berarti kg. Digitnya dibaca langsung, tidak lewat float.
// shortcut: "2" di file bersatuan ton akan terbaca 2 kg, tambah kolom satuan kalau itu terjadi.
function keKg(teks: string): number | null {
  if (/^\d+$/.test(teks)) return Number(teks);
  const ton = /^(\d*)\.(\d{1,3})$/.exec(teks);
  if (!ton) return null;
  return Number(ton[1]) * 1000 + Number(ton[2]!.padEnd(3, '0'));
}

// "6:30" jadi "06:30", supaya jam aman dibandingkan sebagai teks.
function keJam(teks: string): string | null {
  const cocok = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(teks);
  if (!cocok || Number(cocok[1]) > 23 || Number(cocok[2]) > 59) return null;
  return `${cocok[1]!.padStart(2, '0')}:${cocok[2]}`;
}

function tanggalValid(teks: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(teks)) return false;
  const waktu = Date.parse(teks);
  return !Number.isNaN(waktu) && new Date(waktu).toISOString().startsWith(teks);
}
