import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { buildAmortizationSchedule, formatIndianNumber } from '../lib/calculators';

interface AmortizationTableProps {
  principal: number;
  annualRate: number;
  months: number;
}

export function AmortizationTable({ principal, annualRate, months }: AmortizationTableProps) {
  const [groupBy, setGroupBy] = useState<'yearly' | 'monthly'>('yearly');
  const [isOpen, setIsOpen] = useState(true);
  const [showAllMonths, setShowAllMonths] = useState(false);

  const rows = useMemo(
    () => buildAmortizationSchedule(principal, annualRate, months, groupBy),
    [principal, annualRate, months, groupBy]
  );

  const visibleRows = groupBy === 'monthly' && !showAllMonths ? rows.slice(0, 24) : rows;
  const hasMoreMonths = groupBy === 'monthly' && rows.length > 24;

  return (
    <section className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-100">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Repayment Schedule
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {months} monthly installments · {groupBy === 'yearly' ? `${rows.length} years` : `${rows.length} months`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200/70" role="group" aria-label="Schedule view">
            <button
              type="button"
              onClick={() => {
                setGroupBy('yearly');
                setShowAllMonths(false);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                groupBy === 'yearly'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Yearly
            </button>
            <button
              type="button"
              onClick={() => setGroupBy('monthly')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                groupBy === 'monthly'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(prev => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-expanded={isOpen}
          >
            <span>{isOpen ? 'Hide' : 'Show'}</span>
            {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {isOpen && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50/80 text-xs font-semibold text-slate-500 border-b border-slate-200/70">
                  <th className="py-3 px-6 text-left whitespace-nowrap">Period</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Principal</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Interest</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Total Paid</th>
                  <th className="py-3 px-6 text-right whitespace-nowrap">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {visibleRows.map(row => (
                  <tr
                    key={row.period}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-2.5 px-6 font-medium text-slate-900 whitespace-nowrap">
                      {row.label}
                    </td>
                    <td className="py-2.5 px-4 text-right text-blue-700 font-medium whitespace-nowrap">
                      ₹{formatIndianNumber(row.principalPaid, 0)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-violet-700 font-medium whitespace-nowrap">
                      ₹{formatIndianNumber(row.interestPaid, 0)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-700 whitespace-nowrap">
                      ₹{formatIndianNumber(row.totalPaid, 0)}
                    </td>
                    <td className="py-2.5 px-6 text-right text-slate-900 font-medium whitespace-nowrap">
                      ₹{formatIndianNumber(row.closingBalance, 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {hasMoreMonths && (
            <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between bg-slate-50/40">
              <span className="text-xs text-slate-500 tabular-nums">
                Showing {visibleRows.length} of {rows.length} months
              </span>
              <button
                type="button"
                onClick={() => setShowAllMonths(prev => !prev)}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
              >
                {showAllMonths ? 'Show first 24 months' : `Show all ${rows.length} months`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
