import { z } from 'zod';


export const centralCashDepositApiSchema = z.object({
    id: z.number(),
    central_cash_name: z.string(),
    user_email: z.string(),
    date: z.string(),
    amount: z.string(),
    notes: z.string().nullable().optional(),
    type: z.literal('deposit'),
});

export const centralCashWithdrawalApiSchema = z.object({
    id: z.number(),
    central_cash_name: z.string(),
    user_email: z.string(),
    date: z.string(),
    amount: z.string(),
    notes: z.string().nullable().optional(),
    type: z.literal('withdrawal'),
});

export const financialSummarySchema = z.object({
    total_sales: z.string(),
    total_supplier_payments: z.string(),
    total_expenses: z.string(),
    total_other_income: z.string(),
});

export type FinancialSummary = z.infer<typeof financialSummarySchema>;

export const ledgerEntrySchema = z.union([
    centralCashDepositApiSchema,
    centralCashWithdrawalApiSchema,
]);

export type LedgerEntry = z.infer<typeof ledgerEntrySchema>;

export const dailySalesReportSchema = z.object({
    branches: z.array(z.string()),
    daily_sales: z.record(z.string(), z.record(z.string(), z.number())),
});

export type DailySalesReport = z.infer<typeof dailySalesReportSchema>;

export const cashInHandEntrySchema = z.object({
    branch: z.string(),
    opening_balance: z.number(),
    received_amount: z.number(),
    deposit_amount: z.number(),
    closing_balance: z.number(),
});

export type CashInHandEntry = z.infer<typeof cashInHandEntrySchema>;