import type { BarisRekap } from '../core/rekap.ts';
import { rentangMinggu, susunTabel, ton } from './format.ts';
import { kartu } from './ui.tsx';

const judulKolom = 'px-4 py-3 text-xs font-medium tracking-wide text-white uppercase';
// Kolom minggu tetap di tempat saat tabel digeser ke samping di layar sempit.
const lengket = 'sticky left-0 text-left';

export function TabelRekap({ rekap, bulanan }: { rekap: BarisRekap[]; bulanan: boolean }) {
  const { mesin, baris, totalMesin, total } = susunTabel(rekap);

  return (
    <section className={`${kartu} overflow-hidden`}>
      <div className="border-b border-garis px-5 py-4">
        <h2 className="font-semibold">Pemakaian per mesin</h2>
        <p className="mt-0.5 text-sm text-pretty text-redup">
          Dalam ton, Senin sampai Minggu. Bahan yang diretur sudah dikurangkan.
          {bulanan && ' Minggu yang menyeberang bulan ikut bulan hari Seninnya.'}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="bg-kepala">
              <th scope="col" className={`${judulKolom} ${lengket} bg-kepala pl-5`}>Minggu</th>
              {mesin.map((m) => (
                <th key={m} scope="col" className={`${judulKolom} text-right`}>{m}</th>
              ))}
              <th scope="col" className={`${judulKolom} pr-5 text-right`}>Total</th>
            </tr>
          </thead>
          <tbody>
            {baris.map((b) => (
              <tr key={b.mingguMulai} className="group border-t border-garis transition-colors hover:bg-sorot">
                <th scope="row" className={`${lengket} bg-kertas py-3 pr-4 pl-5 font-normal whitespace-nowrap transition-colors group-hover:bg-sorot`}>
                  {rentangMinggu(b.mingguMulai)}
                </th>
                {b.sel.map((kg, i) => (
                  <td key={mesin[i]} className="px-4 py-3 text-right">
                    {kg === undefined ? <span className="text-redup" title="Tidak ada bon">–</span> : ton(kg)}
                  </td>
                ))}
                <td className="py-3 pr-5 pl-4 text-right font-semibold">{ton(b.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-kepala bg-cekung font-semibold">
              <th scope="row" className={`${lengket} bg-cekung py-3 pr-4 pl-5`}>Total</th>
              {totalMesin.map((kg, i) => (
                <td key={mesin[i]} className="px-4 py-3 text-right">{ton(kg)}</td>
              ))}
              <td className="py-3 pr-5 pl-4 text-right text-aksen">{ton(total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
