export class QuantityError extends Error {}

function requireFinite(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new QuantityError(`${label} must be a number.`);
  return value;
}

export interface PercentageChange {
  original: number;
  next: number;
  difference: number;
  percent: number;
  direction: 'increase' | 'decrease' | 'none';
  steps: { title: string; latex: string; note: string }[];
}

export function percentageChange(original: number, next: number): PercentageChange {
  requireFinite(original, 'Original value');
  requireFinite(next, 'New value');
  if (original === 0) throw new QuantityError('The original value cannot be zero.');
  const difference = next - original;
  const percent = (Math.abs(difference) / Math.abs(original)) * 100;
  const direction = difference > 0 ? 'increase' : difference < 0 ? 'decrease' : 'none';
  return {
    original,
    next,
    difference,
    percent,
    direction,
    steps: [
      {
        title: 'Find the change',
        latex: `${fmt(next)} - ${fmt(original)} = ${fmt(difference)}`,
        note: 'Subtract the original value from the new value.',
      },
      {
        title: 'Write the change as a fraction of the original',
        latex: `\\frac{${fmt(Math.abs(difference))}}{${fmt(Math.abs(original))}}`,
        note: 'The original value is the base of the percentage.',
      },
      {
        title: 'Convert to a percentage',
        latex: `\\frac{${fmt(Math.abs(difference))}}{${fmt(Math.abs(original))}} \\times 100\\% = ${fmt(percent)}\\%`,
        note: direction === 'none' ? 'There is no change.' : `This is a percentage ${direction}.`,
      },
    ],
  };
}

export interface DiscountResult {
  markedPrice: number;
  discountPercent: number;
  discount: number;
  sellingPrice: number;
  steps: { title: string; latex: string; note: string }[];
}

export function discount(markedPrice: number, percent: number): DiscountResult {
  requireFinite(markedPrice, 'Marked price');
  requireFinite(percent, 'Discount');
  if (markedPrice < 0) throw new QuantityError('The marked price cannot be negative.');
  if (percent < 0 || percent > 100) throw new QuantityError('The discount must be between 0% and 100%.');
  const amount = (markedPrice * percent) / 100;
  const sellingPrice = markedPrice - amount;
  return {
    markedPrice,
    discountPercent: percent,
    discount: amount,
    sellingPrice,
    steps: [
      { title: 'Discount amount', latex: `${fmt(percent)}\\% \\text{ of } ${fmt(markedPrice)} = \\frac{${fmt(percent)}}{100} \\times ${fmt(markedPrice)} = ${fmt(amount)}`, note: 'A discount is a percentage of the marked price.' },
      { title: 'Selling price', latex: `${fmt(markedPrice)} - ${fmt(amount)} = ${fmt(sellingPrice)}`, note: 'Subtract the discount from the marked price.' },
    ],
  };
}

export interface ProfitLossResult {
  costPrice: number;
  sellingPrice: number;
  outcome: 'profit' | 'loss' | 'none';
  amount: number;
  percent: number;
  steps: { title: string; latex: string; note: string }[];
}

export function profitLoss(costPrice: number, sellingPrice: number): ProfitLossResult {
  requireFinite(costPrice, 'Cost price');
  requireFinite(sellingPrice, 'Selling price');
  if (costPrice <= 0) throw new QuantityError('The cost price must be greater than zero.');
  if (sellingPrice < 0) throw new QuantityError('The selling price cannot be negative.');
  const amount = sellingPrice - costPrice;
  const outcome = amount > 0 ? 'profit' : amount < 0 ? 'loss' : 'none';
  const percent = (Math.abs(amount) / costPrice) * 100;
  return {
    costPrice,
    sellingPrice,
    outcome,
    amount: Math.abs(amount),
    percent,
    steps: [
      {
        title: 'Compare cost and selling price',
        latex: `\\text{SP} - \\text{CP} = ${fmt(sellingPrice)} - ${fmt(costPrice)} = ${fmt(amount)}`,
        note: outcome === 'none' ? 'Cost price equals selling price, so there is no profit or loss.' : `A positive result is profit; a negative result is loss. Here we have a ${outcome}.`,
      },
      {
        title: `Percentage ${outcome === 'none' ? 'change' : outcome}`,
        latex: `\\frac{${fmt(Math.abs(amount))}}{${fmt(costPrice)}} \\times 100\\% = ${fmt(percent)}\\%`,
        note: 'Profit and loss percentages are always calculated on the cost price.',
      },
    ],
  };
}

export interface TaxResult {
  price: number;
  taxPercent: number;
  tax: number;
  total: number;
}

export function addTax(price: number, taxPercent: number): TaxResult {
  requireFinite(price, 'Price');
  requireFinite(taxPercent, 'Tax rate');
  if (price < 0) throw new QuantityError('The price cannot be negative.');
  if (taxPercent < 0 || taxPercent > 100) throw new QuantityError('The tax rate must be between 0% and 100%.');
  const tax = (price * taxPercent) / 100;
  return { price, taxPercent, tax, total: price + tax };
}

export type CompoundingFrequency = 'annual' | 'half-yearly' | 'quarterly' | 'monthly';

export const FREQUENCY_PER_YEAR: Record<CompoundingFrequency, number> = {
  annual: 1,
  'half-yearly': 2,
  quarterly: 4,
  monthly: 12,
};

export const FREQUENCY_LABEL: Record<CompoundingFrequency, string> = {
  annual: 'Annually',
  'half-yearly': 'Half-yearly',
  quarterly: 'Quarterly',
  monthly: 'Monthly',
};

export interface CompoundingPeriod {
  index: number;
  label: string;
  opening: number;
  interest: number;
  closing: number;
}

export interface CompoundInterestResult {
  principal: number;
  ratePercent: number;
  years: number;
  frequency: CompoundingFrequency;
  ratePerPeriod: number;
  periodsPerYear: number;
  amount: number;
  interest: number;
  schedule: CompoundingPeriod[];
  fractionalNote?: string;
}

/**
 * A = P(1 + r/n)^(nt), with the schedule built period by period.
 * If the time is not a whole number of periods, the final part-period earns
 * simple interest at the same annual rate (stated explicitly in the UI).
 */
export function compoundInterest(
  principal: number,
  ratePercent: number,
  years: number,
  frequency: CompoundingFrequency = 'annual',
): CompoundInterestResult {
  requireFinite(principal, 'Principal');
  requireFinite(ratePercent, 'Rate');
  requireFinite(years, 'Time');
  if (principal <= 0) throw new QuantityError('The principal must be greater than zero.');
  if (ratePercent < 0) throw new QuantityError('The rate cannot be negative.');
  if (years <= 0) throw new QuantityError('The time must be greater than zero.');
  if (years > 50) throw new QuantityError('Please use a time of 50 years or less.');

  const n = FREQUENCY_PER_YEAR[frequency];
  const r = ratePercent / 100;
  const ratePerPeriod = r / n;
  const totalPeriods = years * n;
  const wholePeriods = Math.floor(totalPeriods + 1e-9);
  const fraction = Math.max(0, totalPeriods - wholePeriods);

  let balance = principal;
  const schedule: CompoundingPeriod[] = [];
  for (let i = 0; i < wholePeriods; i++) {
    const interest = balance * ratePerPeriod;
    const closing = balance + interest;
    schedule.push({
      index: i + 1,
      label: periodLabel(i + 1, frequency),
      opening: balance,
      interest,
      closing,
    });
    balance = closing;
  }
  let fractionalNote: string | undefined;
  if (fraction > 1e-9) {
    const interest = balance * r * (fraction / n);
    const closing = balance + interest;
    schedule.push({
      index: wholePeriods + 1,
      label: `${Math.round(fraction * 12)} months (part period)`,
      opening: balance,
      interest,
      closing,
    });
    balance = closing;
    fractionalNote = `The last period is a fraction of a compounding period. It earns simple interest at ${ratePercent}% per year, proportionally: balance × rate × time.`;
  }

  const amount = balance;
  return {
    principal,
    ratePercent,
    years,
    frequency,
    ratePerPeriod,
    periodsPerYear: n,
    amount,
    interest: amount - principal,
    schedule,
    fractionalNote,
  };
}

function periodLabel(index: number, frequency: CompoundingFrequency): string {
  switch (frequency) {
    case 'annual':
      return `Year ${index}`;
    case 'half-yearly':
      return `Half-year ${index}`;
    case 'quarterly':
      return `Quarter ${index}`;
    case 'monthly':
      return `Month ${index}`;
  }
}

export const fmt = (x: number, digits = 2): string => {
  if (!Number.isFinite(x)) return '—';
  const rounded = Number(x.toFixed(digits));
  return String(rounded);
};

export function money(x: number): string {
  return `₹${x.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
}

/** Simple interest, used for comparison against compound interest. */
export function simpleInterest(principal: number, ratePercent: number, years: number): { interest: number; amount: number } {
  requireFinite(principal, 'Principal');
  requireFinite(ratePercent, 'Rate');
  requireFinite(years, 'Time');
  if (principal <= 0) throw new QuantityError('The principal must be greater than zero.');
  if (ratePercent < 0) throw new QuantityError('The rate cannot be negative.');
  if (years <= 0) throw new QuantityError('The time must be greater than zero.');
  const interest = (principal * ratePercent * years) / 100;
  return { interest, amount: principal + interest };
}

export function percentageOf(value: number, percent: number): number {
  requireFinite(value, 'Value');
  requireFinite(percent, 'Percentage');
  return (value * percent) / 100;
}

export function increaseBy(value: number, percent: number): number {
  return value + percentageOf(value, percent);
}

export function decreaseBy(value: number, percent: number): number {
  return value - percentageOf(value, percent);
}

export function percentage(value: number, total: number): number {
  if (total === 0) throw new QuantityError('The total cannot be zero.');
  return (value / total) * 100;
}
