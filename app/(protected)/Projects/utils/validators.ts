// Projects/utils/validators.ts

/**
 * Validate if a value is a valid number
 */
export const isValidNumber = (value: any): boolean => {
  if (value === null || value === undefined) return false;
  const num = typeof value === "string" ? parseFloat(value) : value;
  return !isNaN(num) && isFinite(num);
};

/**
 * Validate amount is positive
 */
export const isValidAmount = (amount: number): boolean => {
  return amount > 0 && isValidNumber(amount);
};

/**
 * Validate date range
 */
export const isValidDateRange = (
  startDate: string,
  endDate: string,
): boolean => {
  if (!startDate || !endDate) return false;
  const start = new Date(startDate);
  const end = new Date(endDate);
  return start <= end;
};
