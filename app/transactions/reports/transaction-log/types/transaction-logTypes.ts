import { z } from 'zod';

export const paymentTypeApiSchema = z.object({
  id: z.number(),
  name: z.string(),
});
export type PaymentType = z.infer<typeof paymentTypeApiSchema>;

// Fix the branch schema to match the actual API response
export const transactionBranchSchema = z.object({
  id: z.number(),
  name: z.string(),
  phone_number: z.string().optional(),
  address: z.string().optional(),
  warehouse: z.number().optional(), // Make optional since it's undefined in API
});

export const transactionApiSchema = z.object({
    id: z.number(),
    branch: transactionBranchSchema, // Use the fixed branch schema
    user: z.object({ id: z.number(), email: z.string() }).nullable(),
    date: z.string(),
    amount: z.string(),
    transaction_type: z.string(),
    payment_type: paymentTypeApiSchema,
    supplier: z.object({ id: z.number(), supplier_name: z.string() }).nullable().optional(), // Make optional
    notes: z.string().nullable(),
    source_object_display: z.union([z.string(), z.object({}).passthrough()]).nullable(),
});
export type Transaction = z.infer<typeof transactionApiSchema>;

export const transactionSchema = z.object({
  id: z.number(),
  date: z.string(),
  amount: z.string(),
  transaction_type: z.string(),
  notes: z.string(),
  has_balance_updated: z.boolean(),
  content_type_model: z.string(),
  source_object_id: z.number(),
  source_object_display: z.object({
    id: z.number(),
    amount: z.string(),
    payment_type: z.number(),
    payment_date: z.string(),
    invoice: z.number(),
  }),
  cheque_number: z.string().nullable(),
  cheque_status: z.string().nullable(),
  branch: z.object({
    id: z.number(),
    name: z.string(),
    phone_number: z.string(),
    address: z.string(),
  }),
  user: z.object({
    id: z.number(),
    emp_id: z.string(),
    email: z.string(),
    full_name: z.string(),
  }),
  payment_type: z.object({
    id: z.number(),
    name: z.string(),
  }),
  supplier_details: z.any().nullable(),
  bank_account: z.any().nullable(),
  mfs_account: z.any().nullable(),
  cash_account: z.number().nullable(),
  petty_cash_account: z.any().nullable(),
});

export const paginatedTransactionsSchema = z.object({
    count: z.number(),
    next: z.string().nullable(),
    previous: z.string().nullable(),
    results: z.array(transactionApiSchema),
});
export type PaginatedTransactions = z.infer<typeof paginatedTransactionsSchema>;