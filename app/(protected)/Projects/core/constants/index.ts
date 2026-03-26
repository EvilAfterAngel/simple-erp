// Projects/core/constants/index.ts

export const PROJECT_STATUS = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  COMPLETED: "COMPLETED",
  DELETED: "DELETED",
} as const;

export type ProjectStatus =
  (typeof PROJECT_STATUS)[keyof typeof PROJECT_STATUS];

export const REQUISITION_STATUS = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  DISBURSED: "DISBURSED",
} as const;

export type RequisitionStatus =
  (typeof REQUISITION_STATUS)[keyof typeof REQUISITION_STATUS];

export const ENTRY_TYPE = {
  INCOME: "INCOME",
  EXPENSE: "EXPENSE",
} as const;

export type EntryType = (typeof ENTRY_TYPE)[keyof typeof ENTRY_TYPE];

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

// Status badge configurations - Separate for Projects and Requisitions
export const PROJECT_STATUS_BADGE_CONFIG: Record<
  ProjectStatus,
  {
    variant: "default" | "secondary" | "destructive" | "outline";
    className: string;
    icon: string;
  }
> = {
  [PROJECT_STATUS.PENDING]: {
    variant: "secondary",
    className: "bg-amber-50 text-amber-700 border-amber-200",
    icon: "Clock",
  },
  [PROJECT_STATUS.APPROVED]: {
    variant: "default",
    className: "bg-green-50 text-green-700 border-green-200",
    icon: "CheckCircle",
  },
  [PROJECT_STATUS.COMPLETED]: {
    variant: "outline",
    className: "bg-blue-50 text-blue-700 border-blue-200",
    icon: "CheckCheck",
  },
  [PROJECT_STATUS.DELETED]: {
    variant: "destructive",
    className: "bg-red-50 text-red-700 border-red-200",
    icon: "Ban",
  },
};

export const REQUISITION_STATUS_BADGE_CONFIG: Record<
  RequisitionStatus,
  {
    variant: "default" | "secondary" | "destructive" | "outline";
    className: string;
    icon: string;
  }
> = {
  [REQUISITION_STATUS.PENDING]: {
    variant: "secondary",
    className: "bg-amber-50 text-amber-700 border-amber-200",
    icon: "Clock",
  },
  [REQUISITION_STATUS.APPROVED]: {
    variant: "default",
    className: "bg-green-50 text-green-700 border-green-200",
    icon: "CheckCircle",
  },
  [REQUISITION_STATUS.REJECTED]: {
    variant: "destructive",
    className: "bg-red-50 text-red-700 border-red-200",
    icon: "Ban",
  },
  [REQUISITION_STATUS.DISBURSED]: {
    variant: "outline",
    className: "bg-blue-50 text-blue-700 border-blue-200",
    icon: "CheckCheck",
  },
};

// Combined config for backward compatibility (optional)
export const STATUS_BADGE_CONFIG = {
  ...PROJECT_STATUS_BADGE_CONFIG,
  ...REQUISITION_STATUS_BADGE_CONFIG,
} as Record<
  string,
  {
    variant: "default" | "secondary" | "destructive" | "outline";
    className: string;
    icon: string;
  }
>;
