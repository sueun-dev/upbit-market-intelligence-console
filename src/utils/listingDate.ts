/**
 * Derives a coin's effective listing date (YYYY-MM-DD) from the earliest
 * Upbit KST day-candle timestamp.
 *
 * Upbit's first day-candle represents the day after the actual listing in this
 * dataset, so we subtract one day before formatting.
 */
export function adjustListingDate(kstTimestamp: string): string {
  const base = new Date(`${kstTimestamp}+09:00`);
  base.setDate(base.getDate() - 1);
  return base.toISOString().substring(0, 10);
}
