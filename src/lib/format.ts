/** Western digits with thousands separators, as printed in the content (4,645 · 0.50 · 22.5). */
export function num(n: number, minFrac = 0): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: minFrac, maximumFractionDigits: 2 });
}
