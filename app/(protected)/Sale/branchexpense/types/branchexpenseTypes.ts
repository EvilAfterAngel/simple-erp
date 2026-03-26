// app\(protected)\Sale\branchexpense\types\branchexpenseTypes.ts
import { z } from 'zod';

// Zod Schemas
export const pettyCashExpenseSchema = z.object({
  name: z.string().min(1, 'Expense name is required'),
  petty_cash_account: z.number().int().positive('Petty cash account is required'),
  notes: z.string().nullable().optional(),
  date: z.string(),
  amount: z.string().min(1, 'Amount is required'),
});

export const pettyCashAccountSchema = z.object({
  branch: z.number().int().positive('Branch is required'),
});

// Types
export interface PettyCashExpense {
  id: number;
  name: string;
  petty_cash_account: number;
  petty_cash_account_name?: string;
  branch_name: string;
  notes: string | null;
  date: string;
  amount: string;
  invoice: number | null;
  invoice_number?: string | null;
  
  // Audit fields
  created_by: number | null;
  created_by_email: string | null;
  created_by_full_name?: string | null;
  updated_by: number | null;
  updated_by_email: string | null;
  created_at: string;
  updated_at: string;
  
  // Soft delete fields
  is_active: boolean;
  deleted_at: string | null;
}

export interface PettyCash {
  id: number;
  branch: number;
  branch_name: string;
  balance: string;
  
  // Audit fields
  created_by: number | null;
  created_by_email?: string | null;
  updated_by: number | null;
  updated_by_email?: string | null;
  created_at: string;
  updated_at: string;
  
  // Soft delete fields
  is_active: boolean;
  deleted_at: string | null;
}

export interface FundTransfer {
  id: number;
  date: string;
  amount: string;
  from_account: string;
  to_account?: string;
  notes: string | null;
  user: string;
  user_email?: string;
  is_active?: boolean;
}

export interface PettyCashAccountWithExpenses {
  id: number;
  branch: number;
  branch_name: string;
  balance: string;
  expenses: PettyCashExpense[];
  fund_transfers?: FundTransfer[];
  
  // Audit fields
  created_by: number | null;
  created_by_email?: string | null;
  updated_by: number | null;
  updated_by_email?: string | null;
  created_at: string;
  updated_at: string;
  
  // Soft delete fields
  is_active: boolean;
  deleted_at: string | null;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// Payload types
export type CreatePettyCashExpensePayload = z.infer<typeof pettyCashExpenseSchema>;
export type UpdatePettyCashExpensePayload = Partial<CreatePettyCashExpensePayload>;

// Summary types
export interface DailyExpenseSummary {
  date: string;
  total_amount: number;
  expense_count: number;
}

export interface MonthlyExpenseSummary {
  year: number;
  month: number;
  total_amount: number;
  expense_count: number;
}

export interface ExpenseSummaryResponse {
  summary: DailyExpenseSummary[] | MonthlyExpenseSummary[];
  grand_total: number;
}