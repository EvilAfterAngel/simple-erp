// payroll-management/core/constants/index.ts

export const PAYSLIP_STATUS = {
  PENDING: "PENDING",
  GENERATED: "GENERATED",
  PAID: "PAID",
  CANCELED: "CANCELED",
} as const;

export const TAX_REPORT_STATUS = {
  DRAFT: "DRAFT",
  GENERATED: "GENERATED",
  SUBMITTED: "SUBMITTED",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;

export const PAYSLIP_STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending" },
  { value: "GENERATED", label: "Generated" },
  { value: "PAID", label: "Paid" },
  { value: "CANCELED", label: "Canceled" },
];

export const TAX_REPORT_STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "GENERATED", label: "Generated" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

export const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

export const YEARS = Array.from(
  { length: 10 },
  (_, i) => new Date().getFullYear() - 5 + i,
);

export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
