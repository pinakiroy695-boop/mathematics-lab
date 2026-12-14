/** Shared number formatting for labels, inputs and analysis output. */

export function formatNumber(value: number, significantDigits = 6): string {
  if (Number.isNaN(value)) return 'undefined';
  if (value === Infinity) return '∞';
  if (value === -Infinity) return '−∞';
  if (value === 0) return '0';
  const rounded = Number(value.toPrecision(significantDigits));
  if (rounded === 0) return '0';
  const abs = Math.abs(rounded);
  if (abs >= 1e7 || abs < 1e-4) {
    const [mantissa, exponent] = rounded.toExponential(3).split('e');
    return `${Number(mantissa)}×10^${Number(exponent)}`;
  }
  return String(rounded);
}

export function formatCoordinate(value: number): string {
  return formatNumber(value, 5);
}

export function formatFixed(value: number, decimals: number): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Number(value.toFixed(decimals));
  return String(rounded === 0 ? 0 : rounded);
}

export function formatInterval(min: number, max: number): string {
  return `${formatNumber(min, 5)} to ${formatNumber(max, 5)}`;
}
