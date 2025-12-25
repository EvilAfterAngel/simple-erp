// app\(protected)\Sale\dailyreports\types\PettyCashTypes.ts

import { z } from 'zod';

// --- Query Parameters (REQUIRED FOR ACTIONS) ---
export interface PettyCashQueryParams {
  branch_id?: number;
  date?: string; // Format: YYYY-MM-DD (for single day reports)
  start_date?: string; // Format: YYYY-MM-DD
  end_date?: string; // Format: YYYY-MM-DD
  petty_cash_account?: number; // Filter by specific petty cash account
  page?: number;
  page_size?: number;
}

// --- Common Pagination Interface ---
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// --- Petty Cash Account ---
export const pettyCashAccountSchema = z.object({
  id: z.number(),
  branch: z.number(),
  branch_name: z.string(),
  account_name: z.string(),
  current_balance: z.string().transform(val => parseFloat(val)),
  opening_balance: z.string().transform(val => parseFloat(val)).optional(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

// --- Expense ---
export const expenseSchema = z.object({
  id: z.number(),
  name: z.string(),
  petty_cash_account: z.number(),
  petty_cash_account_name: z.string().optional(),
  branch_name: z.string().optional(),
  invoice: z.number().nullable(),
  invoice_number: z.string().optional(),
  notes: z.string().nullable(),
  date: z.string(),
  amount: z.string().transform(val => parseFloat(val)),
  created_by_email: z.string().email().nullable().optional(), // Made optional
  pettycash_created_at: z.string().datetime().optional(), // Made optional
  pettycash_updated_at: z.string().datetime().optional(), // Made optional
});

// --- Daily Summary Response ---
export const dailySummarySchema = z.object({
  summary: z.array(z.object({
    date: z.string(),
    total_amount: z.number(),
    expense_count: z.number(),
  })),
  grand_total: z.number(),
  filter: z.object({
    date: z.string().optional(),
    start_date: z.string().optional(),
    end_date: z.string().optional(),
    petty_cash_account: z.number().optional().nullable(),
  }).optional(),
});

// --- Monthly Summary Response ---
export const monthlySummarySchema = z.object({
  summary: z.array(z.object({
    year: z.number(),
    month: z.number(),
    total_amount: z.number(),
    expense_count: z.number(),
  })),
  grand_total: z.number(),
});

// --- Daily Petty Cash Overview (for the report view) ---
export const pettyCashDailyOverviewSchema = z.object({
  date: z.string(),
  branch: z.string(),
  branch_id: z.number(),
  accounts: z.array(z.object({
    id: z.number(),
    branch_name: z.string(),
    branch_id: z.number(),
    account_name: z.string(),
    opening_balance: z.number(),
    expenses: z.array(expenseSchema),
    expenses_total: z.number(),
    closing_balance: z.number(),
  })),
  summary: z.object({
    total_accounts: z.number(),
    total_opening_balance: z.number(),
    total_expenses: z.number(),
    total_expenses_amount: z.number(),
    total_closing_balance: z.number(),
  }),
});

// --- TypeScript Types (Inferred) ---
export type PettyCashAccount = z.infer<typeof pettyCashAccountSchema>;
export type Expense = z.infer<typeof expenseSchema>;
export type DailySummary = z.infer<typeof dailySummarySchema>;
export type MonthlySummary = z.infer<typeof monthlySummarySchema>;
export type PettyCashDailyOverview = z.infer<typeof pettyCashDailyOverviewSchema>;

// --- Legacy types (for backward compatibility) ---
// These can be deprecated over time
export type PettyCashAccountDetail = {
  id: number;
  branch_name: string;
  branch_id: number;
  balance: string;
  expenses: Expense[];
  opening_balance?: number;
  closing_balance?: number;
  account_name?: string;
};

export type PettyCashReportSummary = {
  total_accounts: number;
  total_balance: number;
  total_expenses: number;
  total_expenses_today: number;
  average_expense_amount: number;
};

export type PettyCashReport = {
  branch: string;
  report_date: string;
  accounts: PettyCashAccountDetail[];
  summary: PettyCashReportSummary;
};

// --- Request Interfaces ---
export interface CreateExpenseRequest {
  name: string;
  petty_cash_account: number;
  notes?: string;
  date: string;
  amount: number;
  invoice?: number;
}

export interface UpdateExpenseRequest extends Partial<CreateExpenseRequest> {
  id: number;
}

// --- Response Interfaces ---
export interface ApiResponse<T> {
  data: T;
  status: number;
  message?: string;
}

// For specific API responses
export type ExpenseResponse = ApiResponse<Expense>;
export type ExpensesResponse = ApiResponse<PaginatedResponse<Expense>>;
export type DailySummaryResponse = ApiResponse<DailySummary>;
export type MonthlySummaryResponse = ApiResponse<MonthlySummary>;
export type PettyCashAccountsResponse = ApiResponse<PaginatedResponse<PettyCashAccount>>;
export type PettyCashDailyOverviewResponse = ApiResponse<PettyCashDailyOverview>;