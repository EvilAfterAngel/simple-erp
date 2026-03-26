// app/(protected)/Accounts/core/constants/index.ts

export const ACCOUNT_TYPES = [
  "Cash",
  "Petty Cash",
  "Central Cash",
  "Bank Transfer",
  "Card",
  "Cheque",
  "Mobile Payment",
  "Project Fund",
] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const PAYMENT_TYPES = [
  "Cash",
  "Card",
  "Cheque",
  "Bank Transfer",
  "Mobile Payment",
  "Bank Adjustment",
] as const;

export type PaymentType = (typeof PAYMENT_TYPES)[number];

export const TRANSACTION_TYPES = [
  "sale",
  "refund",
  "supplier_payment",
  "expense",
  "income",
  "bank_charge",
  "bank_credit",
  "delivery_income",
] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const AUDIT_ACTIONS = [
  "created",
  "updated",
  "status_changed",
  "deleted",
  "restored",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

// Pagination defaults
export const DEFAULT_PAGE_SIZE = 10;
export const DEFAULT_PAGE = 1;

// Date formats
export const DATE_FORMAT = "yyyy-MM-dd";
export const DATE_TIME_FORMAT = "yyyy-MM-dd HH:mm:ss";
export const DISPLAY_DATE_FORMAT = "MMM dd, yyyy";
export const DISPLAY_DATE_TIME_FORMAT = "MMM dd, yyyy HH:mm";

// Currency
export const CURRENCY = "BDT";
export const CURRENCY_SYMBOL = "৳";
