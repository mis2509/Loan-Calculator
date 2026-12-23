import { useMemo, useState } from 'react';
import {
  Car,
  Gem,
  Home,
  RotateCcw,
  User,
  Zap,
} from 'lucide-react';
import { AmortizationTable } from './components/AmortizationTable';
import { DonutChart } from './components/DonutChart';
import { EBBreakdownTable } from './components/EBBreakdownTable';
import {
  type CalculatorMode,
  type LoanCategory,
  type TariffType,
  type TenureUnit,
  LOAN_DEFAULTS,
  calculateEB,
  calculateLoan,
  formatIndianNumber,
  formatPresetCompact,
  parseIndianAmount,
} from './lib/calculators';

const TABS: { mode: CalculatorMode; label: string; icon: typeof Gem }[] = [
  { mode: 'gold', label: 'Gold', icon: Gem },
  { mode: 'housing', label: 'Housing', icon: Home },
  { mode: 'vehicle', label: 'Vehicle', icon: Car },
  { mode: 'personal', label: 'Personal', icon: User },
  { mode: 'eb', label: 'EB Bill', icon: Zap },
];

const EB_UNIT_PRESETS = [180, 350, 500, 650, 950, 1200];

const RATE_MIN = 5;
const RATE_MAX = 28;
const YEARS_MIN = 1;
const YEARS_MAX = 30;
const MONTHS_MIN = 6;
const MONTHS_MAX = 360;

function sliderFillBackground(value: number, min: number, max: number, colorHex: string): string {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min || 1)) * 100));
  return `linear-gradient(90deg, ${colorHex} ${pct}%, #e2e8f0 ${pct}%)`;
}

export default function App() {
  const [mode, setMode] = useState<CalculatorMode>('gold');

  // Loan calculator state
  const [amountText, setAmountText] = useState<string>(
    formatIndianNumber(LOAN_DEFAULTS.gold.suggestedAmount, 0)
  );
  const [rate, setRate] = useState<number>(LOAN_DEFAULTS.gold.rate);
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>('years');
  const [tenure, setTenure] = useState<number>(LOAN_DEFAULTS.gold.tenureYears);
  const [loanError, setLoanError] = useState<string>('');

  // EB Bill state
  const [tariff, setTariff] = useState<TariffType>('domestic');
  const [unitsText, setUnitsText] = useState<string>('450');
  const [ebError, setEbError] = useState<string>('');

  const isEB = mode === 'eb';
  const activeLoanMeta = !isEB ? LOAN_DEFAULTS[mode] : LOAN_DEFAULTS.gold;
  const ActiveIcon = TABS.find(t => t.mode === mode)?.icon ?? Gem;

  const principalValue = useMemo(() => {
    const parsed = parseIndianAmount(amountText);
    return Number.isNaN(parsed) ? 0 : parsed;
  }, [amountText]);

  const loanResult = useMemo(() => {
    if (isEB || !(principalValue > 0)) return null;
    return calculateLoan({
      category: mode,
      amount: principalValue,
      rate,
      tenure,
      tenureUnit,
    });
  }, [isEB, mode, principalValue, rate, tenure, tenureUnit]);

  const ebUnitsValue = useMemo(() => {
    if (unitsText.trim() === '') return null;
    const num = Number(unitsText);
    return Number.isNaN(num) ? NaN : num;
  }, [unitsText]);

  const ebResult = useMemo(() => {
    if (ebUnitsValue === null || Number.isNaN(ebUnitsValue) || ebUnitsValue < 0) return null;
    return calculateEB(tariff, ebUnitsValue);
  }, [tariff, ebUnitsValue]);

  const handleModeSwitch = (nextMode: CalculatorMode) => {
    setMode(nextMode);
    setLoanError('');
    setEbError('');

    if (nextMode !== 'eb') {
      const meta = LOAN_DEFAULTS[nextMode];
      setRate(meta.rate);
      setTenure(tenureUnit === 'months' ? meta.tenureMonths : meta.tenureYears);
    }
  };

  const handleAmountChange = (raw: string) => {
    if (raw.trim() === '') {
      setAmountText('');
      setLoanError('');
      return;
    }
    const numeric = parseIndianAmount(raw);
    if (Number.isNaN(numeric)) {
      setLoanError('Please enter a valid loan amount.');
      return;
    }
    const clamped = Math.min(numeric, 1000000000);
    setLoanError(clamped <= 0 ? 'Loan amount must be greater than zero.' : '');
    setAmountText(formatIndianNumber(clamped, 0));
  };

  const handleTenureUnitChange = (nextUnit: TenureUnit) => {
    if (nextUnit === tenureUnit) return;
    setTenureUnit(nextUnit);

    if (nextUnit === 'months') {
      setTenure(Math.min(MONTHS_MAX, Math.max(MONTHS_MIN, Math.round(tenure * 12))));
    } else {
      setTenure(Math.min(YEARS_MAX, Math.max(YEARS_MIN, Math.round(tenure / 12) || 1)));
    }
  };

  const handleUnitsChange = (raw: string) => {
    setUnitsText(raw);
    if (raw.trim() === '') {
      setEbError('');
      return;
    }
    const num = Number(raw);
    if (Number.isNaN(num) || num < 0) {
      setEbError('Please enter valid consumed units (0 or more).');
    } else {
      setEbError('');
    }
  };

  const handleReset = () => {
    if (isEB) {
      setTariff('domestic');
      setUnitsText('');
      setEbError('');
    } else {
      const meta = LOAN_DEFAULTS[mode as LoanCategory];
      setAmountText(formatIndianNumber(meta.suggestedAmount, 0));
      setRate(meta.rate);
      setTenureUnit('years');
      setTenure(meta.tenureYears);
      setLoanError('');
    }
  };

  const tenureMin = tenureUnit === 'months' ? MONTHS_MIN : YEARS_MIN;
  const tenureMax = tenureUnit === 'months' ? MONTHS_MAX : YEARS_MAX;
  const tenureStep = tenureUnit === 'months' ? 6 : 1;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: single-row 2/3-zone minimal header */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => handleModeSwitch('gold')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
          >
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white grid place-items-center shadow-xs shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2 3 7v10l9 5 9-5V7l-9-5zm0 2.3 6.6 3.7L12 11.7 5.4 8 12 4.3zM5 9.8l6 3.3v6.6l-6-3.3V9.8zm14 6.6-6 3.3v-6.6l6-3.3v6.6z" />
              </svg>
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              Loan &amp; EB Calculator
            </span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Intro + Mode Switcher Toolbar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {isEB ? 'Tamil Nadu EB Tariff' : activeLoanMeta.label}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {isEB
                ? 'Calculate slab-wise Domestic & Commercial energy charges in rupees.'
                : 'Auto-calculating EMI breakdown, interest share, and repayment schedule.'}
            </p>
          </div>

          <nav
            role="tablist"
            aria-label="Calculator mode"
            className="flex items-center gap-1 p-1 bg-slate-200/60 border border-slate-200/80 rounded-xl overflow-x-auto max-w-full"
          >
            {TABS.map(tab => {
              const Icon = tab.icon;
              const active = mode === tab.mode;
              return (
                <button
                  key={tab.mode}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleModeSwitch(tab.mode)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Main 2-Column Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Controls Card */}
          <section className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl shadow-xs p-6 sm:p-7 flex flex-col justify-between">
            {!isEB ? (
              <div className="space-y-7">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <ActiveIcon className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                    <span className="font-display text-base font-semibold text-slate-900">
                      Loan Parameters
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                    Default {activeLoanMeta.rate.toFixed(2)}% · {activeLoanMeta.tenureYears} yrs
                  </span>
                </div>

                {/* Loan Amount Input */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label htmlFor="loanAmount" className="text-sm font-semibold text-slate-800">
                      Loan Amount
                    </label>
                    <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/15 transition-all">
                      <span className="text-sm font-bold text-slate-500">₹</span>
                      <input
                        id="loanAmount"
                        type="text"
                        inputMode="numeric"
                        value={amountText}
                        onChange={e => handleAmountChange(e.target.value)}
                        placeholder="e.g. 2,00,000"
                        className="w-36 sm:w-44 bg-transparent text-right font-display text-lg font-bold text-slate-900 tabular-nums focus:outline-none placeholder:text-slate-400 placeholder:font-medium"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-500 mr-1">Quick select:</span>
                    {activeLoanMeta.presets.map(preset => {
                      const isSelected = principalValue === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setAmountText(formatIndianNumber(preset, 0));
                            setLoanError('');
                          }}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors tabular-nums whitespace-nowrap shrink-0 cursor-pointer ${
                            isSelected
                              ? 'bg-blue-50 border-blue-200 text-blue-700'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                        >
                          {formatPresetCompact(preset)}
                        </button>
                      );
                    })}
                  </div>

                  {loanError && (
                    <p className="text-xs font-medium text-red-600" role="alert">
                      {loanError}
                    </p>
                  )}
                </div>

                {/* Interest Rate Slider */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="rateSlider" className="text-sm font-semibold text-slate-800">
                      Interest Rate (p.a.)
                    </label>
                    <span className="font-display text-base font-bold text-violet-700 tabular-nums">
                      {rate.toFixed(2)}%
                    </span>
                  </div>
                  <input
                    id="rateSlider"
                    type="range"
                    min={RATE_MIN}
                    max={RATE_MAX}
                    step={0.05}
                    value={rate}
                    onChange={e => setRate(Number(e.target.value))}
                    className="range-slider range-slider-violet"
                    style={{ background: sliderFillBackground(rate, RATE_MIN, RATE_MAX, '#7c3aed') }}
                  />
                  <div className="flex justify-between text-xs text-slate-500 tabular-nums">
                    <span>{RATE_MIN}%</span>
                    <span>{RATE_MAX}%</span>
                  </div>
                </div>

                {/* Tenure Slider + Toggle */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label htmlFor="tenureSlider" className="text-sm font-semibold text-slate-800">
                      Loan Tenure
                    </label>
                    <div className="flex items-center gap-3">
                      <div
                        className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200/70"
                        role="group"
                        aria-label="Tenure unit"
                      >
                        <button
                          type="button"
                          onClick={() => handleTenureUnitChange('years')}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            tenureUnit === 'years'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Years
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTenureUnitChange('months')}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            tenureUnit === 'months'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Months
                        </button>
                      </div>
                      <span className="font-display text-base font-bold text-blue-700 tabular-nums min-w-[78px] text-right">
                        {tenure} {tenureUnit === 'months' ? 'Mo' : tenure === 1 ? 'Yr' : 'Yrs'}
                      </span>
                    </div>
                  </div>
                  <input
                    id="tenureSlider"
                    type="range"
                    min={tenureMin}
                    max={tenureMax}
                    step={tenureStep}
                    value={tenure}
                    onChange={e => setTenure(Number(e.target.value))}
                    className="range-slider"
                    style={{ background: sliderFillBackground(tenure, tenureMin, tenureMax, '#2563eb') }}
                  />
                  <div className="flex justify-between text-xs text-slate-500 tabular-nums">
                    <span>{tenureMin} {tenureUnit === 'months' ? 'months' : 'year'}</span>
                    <span>{tenureMax} {tenureUnit === 'months' ? 'months' : 'years'}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <Zap className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                    <span className="font-display text-base font-semibold text-slate-900">
                      Electricity Usage
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 whitespace-nowrap">
                    Bi-monthly slab estimate
                  </span>
                </div>

                {/* Tariff Segmented Selector */}
                <div className="space-y-2">
                  <span className="block text-sm font-semibold text-slate-800">Tariff Category</span>
                  <div className="grid grid-cols-2 gap-3" role="group" aria-label="Tariff type">
                    <button
                      type="button"
                      onClick={() => setTariff('domestic')}
                      className={`px-4 py-3 text-left rounded-xl border transition-all cursor-pointer ${
                        tariff === 'domestic'
                          ? 'bg-blue-50/70 border-blue-500 text-slate-900 ring-1 ring-blue-500/20'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-sm font-semibold">Domestic</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        200 free units up to 500
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTariff('commercial')}
                      className={`px-4 py-3 text-left rounded-xl border transition-all cursor-pointer ${
                        tariff === 'commercial'
                          ? 'bg-blue-50/70 border-blue-500 text-slate-900 ring-1 ring-blue-500/20'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-sm font-semibold">Commercial</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        ₹6.65 / ₹10.45 flat est.
                      </div>
                    </button>
                  </div>
                </div>

                {/* Units Input */}
                <div className="space-y-2.5">
                  <label htmlFor="unitsInput" className="block text-sm font-semibold text-slate-800">
                    Consumed Units (kWh)
                  </label>
                  <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/15 transition-all">
                    <input
                      id="unitsInput"
                      type="number"
                      min={0}
                      step={1}
                      value={unitsText}
                      onChange={e => handleUnitsChange(e.target.value)}
                      placeholder="e.g. 500"
                      className="flex-1 bg-transparent font-display text-2xl font-bold text-slate-900 tabular-nums focus:outline-none placeholder:text-slate-400 placeholder:font-medium"
                    />
                    <span className="text-sm font-semibold text-slate-500 shrink-0">units</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs text-slate-500 mr-1">Common readings:</span>
                    {EB_UNIT_PRESETS.map(preset => {
                      const active = Number(unitsText) === preset && unitsText !== '';
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setUnitsText(String(preset));
                            setEbError('');
                          }}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors tabular-nums cursor-pointer ${
                            active
                              ? 'bg-blue-50 border-blue-200 text-blue-700'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>

                  {ebError && (
                    <p className="text-xs font-medium text-red-600" role="alert">
                      {ebError}
                    </p>
                  )}
                </div>

                {tariff === 'domestic' && (
                  <p className="text-xs text-slate-500 leading-relaxed pt-1">
                    Under the Domestic tariff, consumption up to <span className="font-semibold text-slate-700">500 units</span> receives 200 free units. Crossing 500 units shifts the subsidy to 100 free units across progressive slabs.
                  </p>
                )}
              </div>
            )}

            {/* Bottom Summary Bar inside left card */}
            <div className="mt-7 pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-4 tabular-nums">
              {!isEB ? (
                <>
                  <div>
                    <div className="text-xs text-slate-500">Total Payable</div>
                    <div className="font-display text-base sm:text-lg font-bold text-slate-900 mt-0.5">
                      ₹{loanResult ? formatIndianNumber(loanResult.totalPayment, 0) : '0'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Interest Share</div>
                    <div className="font-display text-base sm:text-lg font-bold text-slate-900 mt-0.5">
                      {loanResult ? `${loanResult.interestShare.toFixed(1)}%` : '0.0%'}
                    </div>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <div className="text-xs text-slate-500">Installments</div>
                    <div className="font-display text-base sm:text-lg font-bold text-slate-900 mt-0.5">
                      {loanResult ? `${loanResult.months} months` : `${tenureUnit === 'months' ? tenure : tenure * 12} months`}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <div className="text-xs text-slate-500">Free Units</div>
                    <div className="font-display text-base sm:text-lg font-bold text-emerald-700 mt-0.5">
                      {ebResult ? formatIndianNumber(ebResult.freeUnits, 0) : '0'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Paid Units</div>
                    <div className="font-display text-base sm:text-lg font-bold text-slate-900 mt-0.5">
                      {ebResult ? formatIndianNumber(ebResult.paidUnits, 0) : '0'}
                    </div>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <div className="text-xs text-slate-500">Effective Rate</div>
                    <div className="font-display text-base sm:text-lg font-bold text-slate-900 mt-0.5">
                      ₹{ebResult ? ebResult.avgRate.toFixed(2) : '0.00'} / unit
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Right Donut Visualization Card */}
          <aside className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs p-6 sm:p-7 flex flex-col items-center justify-center">
            {!isEB ? (
              <DonutChart
                centerLabel="Monthly EMI"
                centerValue={`₹${loanResult ? formatIndianNumber(loanResult.emi, 0) : '0'}`}
                centerSubtext={loanResult ? `${loanResult.annualRate.toFixed(2)}% p.a.` : undefined}
                primaryRatio={loanResult ? loanResult.principalShare / 100 : 0}
                secondaryRatio={loanResult ? loanResult.interestShare / 100 : 0}
                primaryLabel="Principal"
                primaryValue={`₹${loanResult ? formatIndianNumber(loanResult.principal, 0) : '0'}`}
                primaryColor="blue"
                secondaryLabel="Total Interest"
                secondaryValue={`₹${loanResult ? formatIndianNumber(loanResult.totalInterest, 0) : '0'}`}
                secondaryColor="violet"
              />
            ) : (
              <DonutChart
                centerLabel="Total Bill"
                centerValue={`₹${ebResult ? formatIndianNumber(ebResult.totalAmount, 2) : '0.00'}`}
                centerSubtext={ebResult ? `${formatIndianNumber(ebResult.units, 0)} units` : 'Enter units'}
                primaryRatio={
                  ebResult && ebResult.units > 0 ? ebResult.freeUnits / ebResult.units : 0
                }
                secondaryRatio={
                  ebResult && ebResult.units > 0 ? ebResult.paidUnits / ebResult.units : 0
                }
                primaryLabel="Free Units"
                primaryValue={`${ebResult ? formatIndianNumber(ebResult.freeUnits, 0) : '0'} u`}
                primaryColor="emerald"
                secondaryLabel="Paid Units"
                secondaryValue={`${ebResult ? formatIndianNumber(ebResult.paidUnits, 0) : '0'} u`}
                secondaryColor="blue"
              />
            )}
          </aside>
        </div>

        {/* Lower Detailed Breakdown Section */}
        {!isEB && loanResult && (
          <AmortizationTable
            principal={loanResult.principal}
            annualRate={loanResult.annualRate}
            months={loanResult.months}
          />
        )}

        {isEB && ebResult && ebResult.units >= 0 && unitsText.trim() !== '' && (
          <EBBreakdownTable result={ebResult} />
        )}

        {isEB && unitsText.trim() === '' && (
          <section className="bg-white border border-slate-200/80 rounded-2xl px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Enter your consumed units above to view the slab-wise breakdown.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Choose a quick reading like 350, 500, or 650 to compare Domestic tariff slabs.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
