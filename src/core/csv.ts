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

export type TidakTerbaca = { baris: number; alasan: string };
export type HasilBaca = { bon: Bon[]; tidakTerbaca: TidakTerbaca[] };

const KOLOM = ['no_bukti', 'tanggal', 'jam', 'mesin', 'jenis', 'jumlah', 'keterangan'];

type BarisMentah = { record: string[]; info: { lines: number } };

export function bacaCsv(isi: string): HasilBaca {
  const [header, ...daftar] = parse(isi, {
    bom: true,
    trim: true,
    skip_empty_lines: true,
    skip_records_with_empty_values: true, // Excel suka menyisakan baris ",,,,,,"
    relax_column_count: true, // jumlah kolom dicek sendiri, supaya satu baris tidak menggagalkan file
    relax_quotes: true, // keterangan seperti: dies 2"
    info: true,
  }) as unknown as BarisMentah[];

  if (!header) throw new Error('File CSV kosong');
  const kolom = header.record.map((nama) => nama.toLowerCase());
  const kurang = KOLOM.filter((nama) => !kolom.includes(nama));
  if (kurang.length > 0) throw new Error(`Kolom tidak ditemukan: ${kurang.join(', ')}`);

  const hasil: HasilBaca = { bon: [], tidakTerbaca: [] };

  for (const { record, info } of daftar) {
    const nilai = (nama: string) => record[kolom.indexOf(nama)] ?? '';
    const jam = keJam(nilai('jam'));
    const jenis = nilai('jenis').toUpperCase();
    const jumlahKg = keKg(nilai('jumlah'));

    // info.lines adalah baris terakhir. Satu record bisa memakan beberapa baris.
    const barisTambahan = record.join('').match(/\r\n|\r|\n/g)?.length ?? 0;
    const baris = info.lines - barisTambahan;

    // Enter di dalam keterangan boleh (Alt+Enter di Excel). Enter di kolom lain, atau yang lanjutannya
    // berbentuk satu bon utuh, berarti ada kutip nyasar yang menelan baris lain.
    const kutipNyasar = record.some((isian, i) => {
      const lanjutan = isian.split(/\r\n|\r|\n/).slice(1);
      if (lanjutan.length === 0) return false;
      return kolom[i] !== 'keterangan' || lanjutan.some((teks) => teks.split(',').length >= kolom.length);
    });

    const salah: string[] = [];
    if (kutipNyasar) {
      salah.push(`ada tanda kutip (") yang menggabungkan baris ${baris} sampai ${info.lines}`);
    } else if (record.length !== kolom.length) {
      salah.push(`ada ${record.length} kolom, seharusnya ${kolom.length}`);
    } else {
      if (!nilai('no_bukti')) salah.push('no_bukti kosong');
      if (!tanggalValid(nilai('tanggal'))) salah.push(`tanggal "${nilai('tanggal')}" bukan YYYY-MM-DD yang valid`);
      if (jam === null) salah.push(`jam "${nilai('jam')}" bukan HH:MM yang valid`);
      if (!nilai('mesin')) salah.push('mesin kosong');
      if (jenis !== 'AMBIL' && jenis !== 'RETUR') salah.push(`jenis "${nilai('jenis')}" bukan AMBIL atau RETUR`);
      if (jumlahKg === null) salah.push(`jumlah "${nilai('jumlah')}" harus kg bulat (961) atau ton dengan maksimal 3 desimal (0.764)`);
    }

    if (salah.length > 0) {
      hasil.tidakTerbaca.push({ baris, alasan: salah.join('; ') });
      continue;
    }

    hasil.bon.push({
      noBukti: nilai('no_bukti').toUpperCase(),
      tanggal: nilai('tanggal'),
      jam: jam!,
      mesin: nilai('mesin').toUpperCase(),
      jenis: jenis as Bon['jenis'],
      jumlahKg: jumlahKg!,
      keterangan: nilai('keterangan'),
    });
  }

  const pertama = hasil.tidakTerbaca[0];
  if (hasil.bon.length === 0 && pertama) {
    throw new Error(`Tidak ada satu pun baris yang terbaca. Baris ${pertama.baris}: ${pertama.alasan}`);
  }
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
