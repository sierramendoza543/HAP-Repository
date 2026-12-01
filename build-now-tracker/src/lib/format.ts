export const usd = (n: number | null | undefined, signed = false): string => {
  if (n === null || n === undefined) return "n/a";
  const s = Math.abs(Math.round(n)).toLocaleString("en-US");
  const sign = n < 0 ? "−" : signed && n > 0 ? "+" : "";
  return `${sign}$${s}`;
};
export const int = (n: number | null | undefined, signed = false): string => {
  if (n === null || n === undefined) return "n/a";
  const s = Math.abs(Math.round(n)).toLocaleString("en-US");
  const sign = n < 0 ? "−" : signed && n > 0 ? "+" : "";
  return `${sign}${s}`;
};
export const pct = (n: number | null | undefined, digits = 2): string =>
  n === null || n === undefined || Number.isNaN(n) ? "n/a" : `${(n * 100).toFixed(digits)}%`;
export const score = (n: number | null | undefined, signed = true): string => {
  if (n === null || n === undefined) return "n/a";
  const s = Math.abs(n).toFixed(2);
  return `${n < 0 ? "−" : signed && n > 0 ? "+" : ""}${s}`;
};
