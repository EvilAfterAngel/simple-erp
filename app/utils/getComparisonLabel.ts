export function getComparisonLabel(comparison: number): string {
  const sign = comparison > 0 ? '+' : '';
  return `${sign}${comparison.toFixed(1)}% vs MTD`;
}