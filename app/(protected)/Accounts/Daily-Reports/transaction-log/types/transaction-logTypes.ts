import { paymentTypeSchema } from '../../../bank/actions/schemas';
import { z } from 'zod';

export const paymentTypeApiSchema = z.object({
  id: z.number(),
  name: z.string(),
});
export type PaymentType = z.infer<typeof paymentTypeApiSchema>;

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

// Define invoice schema separately
const invoiceSchema = z.union([
  z.object({
    id: z.number(),
    invoice_number: z.string().optional(),
  }),
  z.number(),
  z.string(),
]);

// Update sourceObjectSchema to handle all cases properly
export const sourceObjectSchema = z.union([
  // For detailed invoice payments (from your data example)
  z.object({
    id: z.number(),
    amount: z.string(),
    payment_type: z.number(),
    payment_date: z.string(),
    invoice: invoiceSchema.optional(),
    purchase_order: z.any().optional(),
  }),
  // For petty cash expenses (from your data example)
  z.object({
    id: z.number(),
    name: z.string().optional(),
    amount: z.string().optional(),
    date: z.string().optional(),
    branch: z.union([z.number(), z.string()]).optional(),
  }),
  // For string representations
  z.string(),
  // For empty or null values
  z.null(),
  z.undefined(),
]);

// Consolidated transactionApiSchema with all properties
export const transactionApiSchema = z.object({
  id: z.union([z.number(), z.string()]),
  date: z.string(),
  amount: z.string(),
  transaction_type: z.string(),
  notes: z.string().nullable(),
  has_balance_updated: z.boolean(),
  content_type_model: z.string().nullable(),
  source_object_id: z.union([z.number(), z.string()]).nullable(),
  source_object_display: sourceObjectSchema,
  cheque_number: z.string().nullable(),
  cheque_status: z.string().nullable(),
  branch: branchSchema,
  user: userSchema.nullable(),
  payment_type: paymentTypeSchema,
  supplier_details: z.string().nullable(),
  bank_account: bankAccountSchema.nullable(),
  mfs_account: mfsAccountSchema.nullable(),
  cash_account: cashAccountSchema.nullable(),
  petty_cash_account: pettyCashAccountSchema.nullable(),
  supplier: z.object({ 
    id: z.number(), 
    supplier_name: z.string() 
  }).nullable().optional(),
});

export type Transaction = z.infer<typeof transactionApiSchema>;

export const paginatedTransactionsSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(transactionApiSchema),
});
export type PaginatedTransactions = z.infer<typeof paginatedTransactionsSchema>;