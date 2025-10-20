// app/transactions/payment-transaction/types/payment-transaction-types.ts

import { z } from 'zod';

// Re-using the schemas we defined for the transaction log page.
// This ensures consistency across your app.

// --- Base Schemas for Nested Objects ---

export const bankSchema = z.object({
  id: z.number(),
  name: z.string(),
});

export const bankAccountSchema = z.object({
  id: z.number(),
  bank_details: bankSchema,
  account_name: z.string(),
  account_number: z.string(),
  balance: z.string(),
  is_default_clearing_account: z.boolean(),
  bank: z.number(),
});

export const mfsAccountSchema = z.object({
  id: z.number(),
  provider_name: z.string(),
  account_number: z.string(),
  balance: z.string(),
});

export const cashAccountSchema = z.object({
  id: z.number(),
  balance: z.string(),
  branch_details: z.object({ id: z.number(), name: z.string() }),
  branch_name: z.string(),
});

export const pettyCashAccountSchema = z.object({
  id: z.number(),
  branch_name: z.string(),
  balance: z.string(),
});

export const branchSchema = z.object({
  id: z.number(),
  name: z.string(),
  phone_number: z.string().nullable(),
  address: z.string().nullable(),
});

export const userSchema = z.object({
  id: z.number(),
  emp_id: z.string().nullable(),
  email: z.string(),
  full_name: z.string().nullable(),
});

export const paymentTypeSchema = z.object({
  id: z.number(),
  name: z.string(),
});

export const supplierSchema = z.object({
  id: z.number(),
  supplier_name: z.string(),
  supplier_address: z.string(),
  supplier_telephone_number: z.string(),
});


// --- Source Object Schemas ---

export const pettyCashExpenseForGFKSchema = z.object({
    id: z.number(),
    name: z.string(),
    amount: z.string(),
    date: z.string(),
    branch: z.number(),
});

export const invoicePaymentForGFKSchema = z.object({
    id: z.number(),
    amount: z.string(),
    payment_type: z.number(),
    payment_date: z.string(),
    invoice: z.number(),
});

export const purchasePaymentForGFKSchema = z.object({
    id: z.number(),
    amount: z.string(),
    payment_type: z.number(),
    payment_date: z.string(),
    purchase_order: z.number(),
});

// Use z.union to correctly type the different possible shapes
export const sourceObjectDisplaySchema = z.union([
    pettyCashExpenseForGFKSchema,
    invoicePaymentForGFKSchema,
    purchasePaymentForGFKSchema,
    z.string() // Allow for the fallback string
]);
export type SourceObjectDisplay = z.infer<typeof sourceObjectDisplaySchema>;


// --- Main Transaction Schema ---

export const transactionSchema = z.object({
  id: z.number(),
  date: z.string().datetime({ offset: true }),
  amount: z.string(),
  transaction_type: z.string(),
  notes: z.string().nullable(),
  has_balance_updated: z.boolean(),
  content_type_model: z.string().nullable(),
  source_object_id: z.number().nullable(),
  source_object_display: sourceObjectDisplaySchema.nullable(),
  cheque_number: z.string().nullable(),
  cheque_status: z.string().nullable(),
  branch: branchSchema,
  user: userSchema.nullable(),
  payment_type: paymentTypeSchema,
  supplier: supplierSchema.nullable(), // Changed from supplier_details: z.string()
  bank_account: bankAccountSchema.nullable(),
  mfs_account: mfsAccountSchema.nullable(),
  cash_account: cashAccountSchema.nullable(),
  petty_cash_account: pettyCashAccountSchema.nullable(),
});

// This is the main type you will import and use in your components
export type Transaction = z.infer<typeof transactionSchema>;

// Schema for the paginated response
export const paginatedTransactionsSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(transactionSchema),
});

export type PaginatedTransactions = z.infer<typeof paginatedTransactionsSchema>;