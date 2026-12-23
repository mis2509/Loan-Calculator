import { Info } from 'lucide-react';
import { type EBResult, formatIndianNumber } from '../lib/calculators';

interface EBBreakdownTableProps {
  result: EBResult;
}

export function EBBreakdownTable({ result }: EBBreakdownTableProps) {
  return (
    <section className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-b border-slate-100">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Slab-Wise Tariff Breakdown
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {result.tariff === 'domestic' ? 'Domestic' : 'Commercial'} tariff · {formatIndianNumber(result.units, 0)} consumed units
          </p>
        </div>
        <div className="text-xs font-medium text-slate-500 tabular-nums">
          Avg. rate: <span className="text-slate-900 font-semibold">₹{result.avgRate.toFixed(2)}</span> / unit
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-slate-50/80 text-xs font-semibold text-slate-500 border-b border-slate-200/70">
              <th className="py-3 px-6 text-left whitespace-nowrap">Unit Range</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Units</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Rate / Unit</th>
              <th className="py-3 px-6 text-right whitespace-nowrap">Cost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 tabular-nums">
            {result.breakdown.map(slab => (
              <tr key={slab.range} className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3 px-6 font-medium text-slate-900 whitespace-nowrap">
                  {slab.range}
                </td>
                <td className="py-3 px-4 text-right text-slate-600 whitespace-nowrap">
                  {formatIndianNumber(slab.units, 0)}
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  {slab.isFree ? (
                    <span className="font-semibold text-emerald-700">Free</span>
                  ) : (
                    <span className="text-slate-700">₹{formatIndianNumber(slab.rate, 2)}</span>
                  )}
                </td>
                <td className="py-3 px-6 text-right font-semibold text-slate-900 whitespace-nowrap">
                  ₹{formatIndianNumber(slab.cost, 2)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50/80 border-t border-slate-200/80 tabular-nums">
              <td className="py-3 px-6 font-semibold text-slate-900">Total Energy Charge</td>
              <td className="py-3 px-4 text-right font-semibold text-slate-700">
                {formatIndianNumber(result.units, 0)}
              </td>
              <td className="py-3 px-4 text-right text-xs text-slate-500">—</td>
              <td className="py-3 px-6 text-right font-display font-bold text-base text-slate-900">
                ₹{formatIndianNumber(result.totalAmount, 2)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="px-6 py-3.5 bg-slate-50/40 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500">
        <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">{result.note}</p>
      </div>
    </section>
  );
}
