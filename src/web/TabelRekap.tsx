import type { BarisRekap } from '../core/rekap.ts';
import { rentangMinggu, susunTabel, ton } from './format.ts';

const judulKolom = 'px-4 py-3 text-xs font-medium tracking-wide text-slate-500 uppercase';

export function TabelRekap({ rekap }: { rekap: BarisRekap[] }) {
  const { mesin, baris, totalMesin, total } = susunTabel(rekap);

  return (
    <section className="rounded-xl border border-slate-200">
      <div className="border-b border-slate-200 px-5 py-4">
        <h2 className="font-semibold text-slate-900">Pemakaian per mesin</h2>
        <p className="mt-0.5 text-sm text-slate-600">Dalam ton, Senin sampai Minggu. Bahan yang diretur sudah dikurangkan.</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr>
              <th scope="col" className={`${judulKolom} pl-5 text-left`}>Minggu</th>
              {mesin.map((m) => (
                <th key={m} scope="col" className={`${judulKolom} text-right`}>{m}</th>
              ))}
              <th scope="col" className={`${judulKolom} pr-5 text-right`}>Total</th>
            </tr>
          </thead>
          <tbody>
            {baris.map((b) => (
              <tr key={b.mingguMulai} className="border-t border-slate-100 transition-colors hover:bg-slate-50">
                <th scope="row" className="py-3 pr-4 pl-5 text-left font-normal whitespace-nowrap text-slate-900">
                  {rentangMinggu(b.mingguMulai)}
                </th>
                {b.sel.map((kg, i) => (
                  <td key={mesin[i]} className="px-4 py-3 text-right text-slate-900">
                    {kg === undefined ? <span className="text-slate-500" title="Tidak ada bon">–</span> : ton(kg)}
                  </td>
                ))}
                <td className="py-3 pr-5 pl-4 text-right font-semibold text-slate-900">{ton(b.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200 bg-slate-50 font-semibold text-slate-900">
              <th scope="row" className="rounded-bl-xl py-3 pr-4 pl-5 text-left">Total</th>
              {totalMesin.map((kg, i) => (
                <td key={mesin[i]} className="px-4 py-3 text-right">{ton(kg)}</td>
              ))}
              <td className="rounded-br-xl py-3 pr-5 pl-4 text-right text-blue-700">{ton(total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
