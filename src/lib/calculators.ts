export type LoanCategory = 'gold' | 'housing' | 'vehicle' | 'personal';
export type CalculatorMode = LoanCategory | 'eb';
export type TenureUnit = 'years' | 'months';
export type TariffType = 'domestic' | 'commercial';

export interface LoanDefaultMeta {
  category: LoanCategory;
  label: string;
  shortLabel: string;
  rate: number;
  tenureYears: number;
  tenureMonths: number;
  suggestedAmount: number;
  presets: number[];
}

export const LOAN_DEFAULTS: Record<LoanCategory, LoanDefaultMeta> = {
  gold: {
    category: 'gold',
    label: 'Gold Loan',
    shortLabel: 'Gold',
    rate: 9.5,
    tenureYears: 2,
    tenureMonths: 24,
    suggestedAmount: 200000,
    presets: [100000, 200000, 500000, 1000000],
  },
  housing: {
    category: 'housing',
    label: 'Housing Loan',
    shortLabel: 'Housing',
    rate: 8.75,
    tenureYears: 20,
    tenureMonths: 240,
    suggestedAmount: 3500000,
    presets: [2000000, 3500000, 5000000, 7500000],
  },
  vehicle: {
    category: 'vehicle',
    label: 'Vehicle Loan',
    shortLabel: 'Vehicle',
    rate: 9.25,
    tenureYears: 5,
    tenureMonths: 60,
    suggestedAmount: 800000,
    presets: [300000, 800000, 1200000, 2000000],
  },
  personal: {
    category: 'personal',
    label: 'Personal Loan',
    shortLabel: 'Personal',
    rate: 11.5,
    tenureYears: 3,
    tenureMonths: 36,
    suggestedAmount: 300000,
    presets: [100000, 300000, 500000, 1000000],
  },
};

export interface LoanResult {
  category: LoanCategory;
  label: string;
  principal: number;
  annualRate: number;
  months: number;
  emi: number;
  totalInterest: number;
  totalPayment: number;
  interestShare: number;
  principalShare: number;
}

export interface AmortizationRow {
  period: number;
  label: string;
  openingBalance: number;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  closingBalance: number;
}

export interface EBSlab {
  range: string;
  units: number;
  rate: string;
  isFree: boolean;
  cost: number;
}

export interface EBResult {
  tariff: TariffType;
  units: number;
  freeUnits: number;
  paidUnits: number;
  totalAmount: number;
  avgRate: number;
  breakdown: EBSlab[];
  note: string;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function formatIndianNumber(value: number | string, decimals = 0): string {
  const num = Number(value);
  if (Number.isNaN(num)) return '';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const fixed = decimals > 0 ? abs.toFixed(decimals) : String(Math.round(abs));
  const parts = fixed.split('.');
  let intPart = parts[0];
  const fracPart = parts[1] ? `.${parts[1]}` : '';

  if (abs >= 100000) {
    const last3 = intPart.slice(-3);
    const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    intPart = rest ? `${rest},${last3}` : last3;
  } else {
    intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  return `${sign}${intPart}${fracPart}`;
}

export function parseIndianAmount(str: string): number {
  const cleaned = String(str || '').replace(/[^\d.]/g, '');
  if (!cleaned) return NaN;
  return Number(cleaned);
}

export function formatPresetCompact(value: number): string {
  if (value >= 10000000) {
    const cr = value / 10000000;
    return `₹${Number.isInteger(cr) ? cr : cr.toFixed(1)}Cr`;
  }
  if (value >= 100000) {
    const l = value / 100000;
    return `₹${Number.isInteger(l) ? l : l.toFixed(1)}L`;
  }
  return `₹${formatIndianNumber(value, 0)}`;
}

export function calculateLoan(payload: {
  category: LoanCategory;
  amount: number;
  rate: number;
  tenure: number;
  tenureUnit: TenureUnit;
}): LoanResult | null {
  const principal = Number(payload.amount);
  const annualRate = Number(payload.rate);
  const tenureValue = Number(payload.tenure);

  if (!(principal > 0) || !(tenureValue > 0) || Number.isNaN(annualRate) || annualRate < 0) {
    return null;
  }

  const months = payload.tenureUnit === 'months'
    ? Math.max(1, Math.round(tenureValue))
    : Math.max(1, Math.round(tenureValue * 12));
  const monthlyRate = annualRate / 12 / 100;

  let emi = 0;
  let totalPayment = 0;

  if (monthlyRate === 0) {
    emi = principal / months;
    totalPayment = principal;
  } else {
    const factor = Math.pow(1 + monthlyRate, months);
    emi = (principal * monthlyRate * factor) / (factor - 1);
    totalPayment = emi * months;
  }

  const totalInterest = Math.max(0, totalPayment - principal);
  const interestShare = totalPayment > 0 ? (totalInterest / totalPayment) * 100 : 0;
  const principalShare = totalPayment > 0 ? (principal / totalPayment) * 100 : 0;

  return {
    category: payload.category,
    label: LOAN_DEFAULTS[payload.category]?.label ?? 'Loan',
    principal: round2(principal),
    annualRate: round2(annualRate),
    months,
    emi: round2(emi),
    totalInterest: round2(totalInterest),
    totalPayment: round2(totalPayment),
    interestShare,
    principalShare,
  };
}

export function buildAmortizationSchedule(
  principal: number,
  annualRate: number,
  months: number,
  groupBy: 'yearly' | 'monthly'
): AmortizationRow[] {
  if (!(principal > 0) || !(months > 0) || annualRate < 0) return [];

  const monthlyRate = annualRate / 12 / 100;
  const emi = monthlyRate === 0
    ? principal / months
    : (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);

  const monthlyRows: AmortizationRow[] = [];
  let balance = principal;

  for (let m = 1; m <= months; m++) {
    const opening = balance;
    const interest = monthlyRate === 0 ? 0 : opening * monthlyRate;
    const principalPaid = m === months ? opening : Math.min(opening, emi - interest);
    const closing = Math.max(0, opening - principalPaid);
    monthlyRows.push({
      period: m,
      label: `Month ${m}`,
      openingBalance: round2(opening),
      principalPaid: round2(principalPaid),
      interestPaid: round2(interest),
      totalPaid: round2(principalPaid + interest),
      closingBalance: round2(closing),
    });
    balance = closing;
  }

  if (groupBy === 'monthly') {
    return monthlyRows;
  }

  const yearlyRows: AmortizationRow[] = [];
  const yearsCount = Math.ceil(monthlyRows.length / 12);

  for (let y = 0; y < yearsCount; y++) {
    const slice = monthlyRows.slice(y * 12, (y + 1) * 12);
    if (slice.length === 0) continue;
    const first = slice[0];
    const last = slice[slice.length - 1];
    const sumPrincipal = slice.reduce((acc, r) => acc + r.principalPaid, 0);
    const sumInterest = slice.reduce((acc, r) => acc + r.interestPaid, 0);
    const sumTotal = slice.reduce((acc, r) => acc + r.totalPaid, 0);
    yearlyRows.push({
      period: y + 1,
      label: `Year ${y + 1}`,
      openingBalance: first.openingBalance,
      principalPaid: round2(sumPrincipal),
      interestPaid: round2(sumInterest),
      totalPaid: round2(sumTotal),
      closingBalance: last.closingBalance,
    });
  }

  return yearlyRows;
}

export function calculateEB(tariff: TariffType, rawUnits: number): EBResult | null {
  if (Number.isNaN(rawUnits) || rawUnits < 0) return null;

  const units = Math.floor(rawUnits);
  const breakdown: EBSlab[] = [];
  let total = 0;
  let freeUnits = 0;

  if (tariff === 'domestic') {
    if (units <= 500) {
      freeUnits = Math.min(units, 200);
      breakdown.push({
        range: '1 - 200',
        units: freeUnits,
        rate: 'Free',
        isFree: true,
        cost: 0,
      });
      if (units > 200) {
        const u = Math.min(units, 400) - 200;
        const cost = u * 4.7;
        total += cost;
        breakdown.push({ range: '201 - 400', units: u, rate: '4.70', isFree: false, cost: round2(cost) });
      }
      if (units > 400) {
        const u = units - 400;
        const cost = u * 6.3;
        total += cost;
        breakdown.push({ range: '401 - 500', units: u, rate: '6.30', isFree: false, cost: round2(cost) });
      }
    } else {
      freeUnits = Math.min(units, 100);
      breakdown.push({
        range: '1 - 100',
        units: freeUnits,
        rate: 'Free',
        isFree: true,
        cost: 0,
      });
      const u101_400 = Math.min(units, 400) - 100;
      if (u101_400 > 0) {
        const cost = u101_400 * 4.7;
        total += cost;
        breakdown.push({ range: '101 - 400', units: u101_400, rate: '4.70', isFree: false, cost: round2(cost) });
      }
      if (units > 400) {
        const u401_500 = Math.min(units, 500) - 400;
        const cost = u401_500 * 6.3;
        total += cost;
        breakdown.push({ range: '401 - 500', units: u401_500, rate: '6.30', isFree: false, cost: round2(cost) });
      }
      if (units > 500) {
        const u501_600 = Math.min(units, 600) - 500;
        const cost = u501_600 * 8.4;
        total += cost;
        breakdown.push({ range: '501 - 600', units: u501_600, rate: '8.40', isFree: false, cost: round2(cost) });
      }
      if (units > 600) {
        const u601_800 = Math.min(units, 800) - 600;
        const cost = u601_800 * 9.45;
        total += cost;
        breakdown.push({ range: '601 - 800', units: u601_800, rate: '9.45', isFree: false, cost: round2(cost) });
      }
      if (units > 800) {
        const u801_1000 = Math.min(units, 1000) - 800;
        const cost = u801_1000 * 10.5;
        total += cost;
        breakdown.push({ range: '801 - 1000', units: u801_1000, rate: '10.50', isFree: false, cost: round2(cost) });
      }
      if (units > 1000) {
        const uAbove = units - 1000;
        const cost = uAbove * 11.55;
        total += cost;
        breakdown.push({ range: 'Above 1000', units: uAbove, rate: '11.55', isFree: false, cost: round2(cost) });
      }
    }
  } else {
    const rate = units <= 100 ? 6.65 : 10.45;
    total = units * rate;
    breakdown.push({
      range: `0 - ${units} (Est.)`,
      units,
      rate: rate.toFixed(2),
      isFree: false,
      cost: round2(total),
    });
  }

  const paidUnits = Math.max(0, units - freeUnits);
  const avgRate = units > 0 ? total / units : 0;

  return {
    tariff,
    units,
    freeUnits,
    paidUnits,
    totalAmount: round2(total),
    avgRate: round2(avgRate),
    breakdown,
    note: tariff === 'commercial'
      ? 'Estimated commercial energy charge; fixed/demand charges, FSA, and taxes vary.'
      : 'Energy charge slab estimate; fixed charges, FSA, and government orders may apply.',
  };
}
