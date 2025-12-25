import { z } from 'zod';

// Source collection items
export const cardSourceSchema = z.object({
  name: z.string(),
  total: z.number(),
});

export const mfsSourceSchema = z.object({
  name: z.string(),
  total: z.number(),
});

export const bankDepositSourceSchema = z.object({
  name: z.string(),
  total: z.number(),
});

// Collections summary
export const collectionsSummarySchema = z.object({
  daily_sales: z.number().min(0),
  sales_on_account: z.number().min(0),
  collection_from_sales: z.number().min(0),
  collection_from_ar: z.number().min(0),
  collection_from_others: z.number().min(0),
  total_collections: z.number().min(0),
}).refine(data => {
  // Validate that total_collections is roughly equal to sum of components
  // Using toFixed(2) to handle floating point precision
  const sum = data.daily_sales + data.sales_on_account + 
              data.collection_from_sales + data.collection_from_ar + 
              data.collection_from_others;
  return Math.abs(data.total_collections - sum) < 0.01;
}, {
  message: "total_collections should equal the sum of all collection components",
  path: ["total_collections"]
});

// Source of collection
export const sourceOfCollectionSchema = z.object({
  card: z.array(cardSourceSchema),
  mfs: z.array(mfsSourceSchema),
  bank_deposit: z.array(bankDepositSourceSchema),
  cheque_in_hand: z.number(),
  cash_in_hand: z.number(),
});

// Daily cash section
export const dailyCashSchema = z.object({
  previous_balance: z.number(),
  received_amount: z.number(),
  payment_to_central_cash: z.number(),
  payment_to_customer: z.number(),
  new_balance: z.number(),
});

// Petty cash section
export const pettyCashSchema = z.object({
  previous_balance: z.number(),
  received_amount: z.number(),
  expense_amount: z.number(),
  new_balance: z.number(),
});

// Main daily cashflow report schema
export const dailyCashflowReportSchema = z.object({
  branch_name: z.string(),
  date: z.string(),
  collections_summary: collectionsSummarySchema,
  source_of_collection: sourceOfCollectionSchema,
  daily_cash: dailyCashSchema,
  petty_cash: pettyCashSchema,
});

// Query parameters for fetching cashflow report
export const dailyCashflowQuerySchema = z.object({
  branch_id: z.coerce.number().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  page: z.coerce.number().int().positive().optional().default(1),
  page_size: z.coerce.number().int().positive().max(100).optional().default(20),
});

// Export types
export type DailyCashflowReport = z.infer<typeof dailyCashflowReportSchema>;
export type DailyCashflowQuery = z.infer<typeof dailyCashflowQuerySchema>;
export type CollectionsSummary = z.infer<typeof collectionsSummarySchema>;
export type SourceOfCollection = z.infer<typeof sourceOfCollectionSchema>;
export type DailyCash = z.infer<typeof dailyCashSchema>;
export type PettyCash = z.infer<typeof pettyCashSchema>;
export type CardSource = z.infer<typeof cardSourceSchema>;
export type MFSSource = z.infer<typeof mfsSourceSchema>;
export type BankDepositSource = z.infer<typeof bankDepositSourceSchema>;