// app/(protected)/Sale/dailyreports/types/pettycashreportTypes.ts

// Expense interface
export interface Expense {
  id: number;
  name: string;
  amount: number;
  date: string;
  notes: string | null;
  petty_cash_account: number;
  petty_cash_account_name: string;
  invoice: number | null;
  invoice_number: string | null;
  branch_name: string;
  created_by_email: string | null;
  pettycash_created_at: string;
  pettycash_updated_at: string;
}

// Petty cash account detail
export interface PettyCashAccountDetail {
  id: number;
  branch_name: string;
  branch_id: number;
  balance: string;
  expenses: Expense[];
  opening_balance: number;
  closing_balance: number;
  account_name: string;
}

// Petty cash report summary
export interface PettyCashReportSummary {
  total_accounts: number;
  total_balance: number;
  total_expenses: number;
  total_expenses_today: number;
  average_expense_amount: number;
}

// Main petty cash report
export interface PettyCashReport {
  branch: string;
  report_date: string;
  accounts: PettyCashAccountDetail[];
  summary: PettyCashReportSummary;
}

// Paginated expenses response
export interface PaginatedExpensesResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Expense[];
}
