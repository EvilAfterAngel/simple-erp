import { paymentTypeSchema } from '@/app/transactions/bank/actions/schemas';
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

export const sourceObjectSchema = z.object({
  id: z.number(),
  amount: z.string(),
  payment_type: z.number(),
  payment_date: z.string(),
  invoice: z.number().optional(),
  purchase_order: z.number().optional(),
});

// Consolidated transactionApiSchema with all properties
export const transactionApiSchema = z.object({
  id: z.number(),
  date: z.string().datetime({ offset: true }),
  amount: z.string(),
  transaction_type: z.string(),
  notes: z.string().nullable(),
  has_balance_updated: z.boolean(),
  content_type_model: z.string().nullable(),
  source_object_id: z.number().nullable(),
  source_object_display: sourceObjectSchema.nullable(),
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

// This is the type you will import into your components
export type Transaction = z.infer<typeof transactionApiSchema>;

export const paginatedTransactionsSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(transactionApiSchema),
});
export type PaginatedTransactions = z.infer<typeof paginatedTransactionsSchema>;

export const transactionSchema = z.object({
  id: z.number(),
  date: z.string(),
  amount: z.string(),
  transaction_type: z.string(),
  notes: z.string().nullable(),
  has_balance_updated: z.boolean(),
  content_type_model: z.string().nullable(),
  source_object_id: z.number().nullable(),
  source_object_display: z.object({
    id: z.number(),
    amount: z.string(),
    payment_type: z.number(),
    payment_date: z.string(),
    invoice: z.number(),
  }).nullable(),
  cheque_number: z.string().nullable(),
  cheque_status: z.string().nullable(),
  branch: z.object({
    id: z.number(),
    name: z.string(),
    phone_number: z.string().nullable(),
    address: z.string().nullable(),
  }),
  user: z.object({
    id: z.number(),
    emp_id: z.string().nullable(),
    email: z.string(),
    full_name: z.string().nullable(),
  }).nullable(),
  payment_type: z.object({
    id: z.number(),
    name: z.string(),
  }),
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