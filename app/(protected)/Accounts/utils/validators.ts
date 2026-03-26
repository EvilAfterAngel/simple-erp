// app/(protected)/Accounts/utils/validators.ts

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

/**
 * Validate account transfer
 */
export const validateTransfer = (
  fromAccount: { type: string; branch?: string },
  toAccount: { type: string; branch?: string },
  amount: number,
): { valid: boolean; error?: string } => {
  if (amount <= 0) {
    return { valid: false, error: "Amount must be greater than 0" };
  }

  // Cannot transfer to same account type without specific identifiers
  if (
    fromAccount.type === toAccount.type &&
    !fromAccount.branch &&
    !toAccount.branch
  ) {
    return {
      valid: false,
      error:
        "Cannot transfer to the same account type without branch specification",
    };
  }

  // Branch cash accounts can only transfer to Central Cash, Bank, MFS, or same branch petty cash
  if (
    fromAccount.type === "Cash" &&
    toAccount.type !== "Central Cash" &&
    toAccount.type !== "Bank Transfer" &&
    toAccount.type !== "Mobile Payment" &&
    toAccount.type !== "Petty Cash"
  ) {
    return {
      valid: false,
      error:
        "Cash accounts can only transfer to Central Cash, Bank, MFS, or Petty Cash",
    };
  }

  return { valid: true };
};
