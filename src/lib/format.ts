/** Western digits with thousands separators, as printed in the content (4,645 · 0.50 · 22.5). */
export function num(n: number, minFrac = 0): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: minFrac, maximumFractionDigits: 2 });
}

/** «ريال» with the Arabic number agreement used in the content is not attempted; we print the unit plainly. */
export const sar = (n: number) => `${num(n, n % 1 ? 2 : 0)} ريال`;
