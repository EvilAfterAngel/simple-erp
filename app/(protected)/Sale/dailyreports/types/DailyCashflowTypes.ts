// app\(protected)\Sale\dailyreports\types\DailyCashflowTypes.ts
import { z } from "zod";

// Card payment schema
export const CardPaymentSchema = z.object({
  name: z.string(),
  total: z.number(),
});

// MFS payment schema
export const MFSPaymentSchema = z.object({
  name: z.string(),
  total: z.number(),
});

// Bank deposit schema
export const BankDepositSchema = z.object({
  name: z.string(),
  total: z.number(),
});

// Source of collection schema
export const SourceOfCollectionSchema = z.object({
  card: z.array(CardPaymentSchema),
  mfs: z.array(MFSPaymentSchema),
  bank_deposit: z.array(BankDepositSchema),
  cheque_in_hand: z.number(),
  cash_in_hand: z.number(),
});

// Collections summary schema
export const CollectionsSummarySchema = z.object({
  daily_sales: z.number(),
  sales_on_account: z.number(),
  collection_from_sales: z.number(),
  collection_from_ar: z.number(),
  collection_from_others: z.number(),
  total_collections: z.number(),
});

// Daily cash schema
export const DailyCashSchema = z.object({
  previous_balance: z.number(),
  received_amount: z.number(),
  payment_to_central_cash: z.number(),
  payment_to_customer: z.number(),
  new_balance: z.number(),
});

// Petty cash schema
export const PettyCashSchema = z.object({
  previous_balance: z.number(),
  received_amount: z.number(),
  expense_amount: z.number(),
  new_balance: z.number(),
});

// Main daily cashflow report schema
export const DailyCashflowReportSchema = z.object({
  branch: z.string(),
  report_date: z.string(),
  collections_summary: CollectionsSummarySchema,
  source_of_collection: SourceOfCollectionSchema,
  daily_cash: DailyCashSchema,
  petty_cash: PettyCashSchema,
});

// Query params schema
export const DailyCashflowQuerySchema = z.object({
  branch_id: z.number(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
});

// Types
export type CardPayment = z.infer<typeof CardPaymentSchema>;
export type MFSPayment = z.infer<typeof MFSPaymentSchema>;
export type BankDeposit = z.infer<typeof BankDepositSchema>;
export type SourceOfCollection = z.infer<typeof SourceOfCollectionSchema>;
export type CollectionsSummary = z.infer<typeof CollectionsSummarySchema>;
export type DailyCash = z.infer<typeof DailyCashSchema>;
export type PettyCash = z.infer<typeof PettyCashSchema>;
export type DailyCashflowReport = z.infer<typeof DailyCashflowReportSchema>;
export type DailyCashflowQuery = z.infer<typeof DailyCashflowQuerySchema>;
