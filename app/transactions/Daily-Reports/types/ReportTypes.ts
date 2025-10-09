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
    total_sales: z.number(),
    total_supplier_payments: z.number(),
    total_expenses: z.number(),
    total_other_income: z.number(),
});

export type FinancialSummary = z.infer<typeof financialSummarySchema>;

export const ledgerEntrySchema = z.object({
    id: z.string(),
    date: z.string().datetime(),
    type: z.union([
        z.literal('transfer_in'),
        z.literal('transfer_out'),
        z.literal('capital_deposit'),
        z.literal('owner_withdrawal'),
    ]),
    amount: z.string().or(z.number()),
    summary: z.string(),
});

export type LedgerEntry = z.infer<typeof ledgerEntrySchema>;

/**
 * Schemas for the DETAILED view from /.../ledger/<transaction_id>/
 */

// 1. Detail for a Transfer (in or out)
export const ledgerTransferDetailSchema = z.object({
    id: z.number(),
    branch: z.string(),
    user: z.string(),
    // --- FIX IS HERE ---
    date: z.string().datetime({ offset: true }), // Allow timezone offsets
    amount: z.string(),
    from_account: z.string(),
    to_account: z.string(),
    notes: z.string().nullable(),
    type: z.union([z.literal('transfer_in'), z.literal('transfer_out')]),
});
// 2. Detail for a Capital Deposit
export const ledgerDepositDetailSchema = z.object({
    id: z.number(),
    central_cash_name: z.string(),
    user_email: z.string(),
    // --- FIX IS HERE ---
    date: z.string().datetime({ offset: true }), // Allow timezone offsets
    amount: z.string(),
    notes: z.string().nullable(),
    type: z.literal('capital_deposit'),
});

// 3. Detail for an Owner Withdrawal
export const ledgerWithdrawalDetailSchema = z.object({
    id: z.number(),
    central_cash_name: z.string(),
    user_email: z.string(),
    // --- FIX IS HERE ---
    date: z.string().datetime({ offset: true }), // Allow timezone offsets
    amount: z.string(),
    notes: z.string().nullable(),
    type: z.literal('owner_withdrawal'),
});


/**
 * A union of all possible detail responses.
 * The function fetching the detail will return this type.
 */
export const ledgerDetailSchema = z.union([
    ledgerTransferDetailSchema,
    ledgerDepositDetailSchema,
    ledgerWithdrawalDetailSchema,
]);

export type LedgerDetail = z.infer<typeof ledgerDetailSchema>;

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

