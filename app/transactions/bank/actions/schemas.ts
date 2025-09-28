// app/transactions/bank-accounts/actions/schemas.ts

import { z } from 'zod';

// Simple Bank Schema
export const bankSchema = z.object({
    id: z.number(),
    name: z.string(),
});
export type BankPayload = z.infer<typeof bankSchema>;

// BankAccount Schema and Payload
export const bankAccountSchema = z.object({
    id: z.number(),
    bank_details: bankSchema,
    account_name: z.string(),
    account_number: z.string(),
    balance: z.string(),
    is_default_clearing_account: z.boolean(),
    bank: z.number(),
});
export type BankAccountPayload = z.infer<typeof bankAccountSchema>;

export const bankAccountCreateSchema = z.object({
    bank: z.number(),
    account_name: z.string().min(1),
    account_number: z.string().min(1),
    is_default_clearing_account: z.boolean(),
});
export type BankAccountCreatePayload = z.infer<typeof bankAccountCreateSchema>;

// MFSAccount Schema and Payload
export const mfsAccountSchema = z.object({
    provider_name: z.string().min(1),
    account_number: z.string().min(1),
    balance: z.number(),
});
export type MFSAccountPayload = z.infer<typeof mfsAccountSchema>;

// CashAccount Schema and Payload
export const cashAccountSchema = z.object({
    id: z.number(),
    balance: z.string(),
    branch_details: z.object({
        id: z.number(),
        name: z.string(),
    }),
});

export type CashAccountPayload = z.infer<typeof cashAccountSchema>;

// PettyCashAccount Schema and Payload (Potentially needs updating based on API response)
export const pettyCashAccountSchema = z.object({
    branch: z.number(), // Assuming branch is a number (ID)
    balance: z.number(),
});
export type PettyCashAccountPayload = z.infer<typeof pettyCashAccountSchema>;

// PaymentType Schema and Payload
export const paymentTypeSchema = z.object({
    name: z.string().min(1),
});
export type PaymentTypePayload = z.infer<typeof paymentTypeSchema>;
export const bankAccountUpdateSchema = bankAccountCreateSchema.partial();
export type BankAccountUpdatePayload = z.infer<typeof bankAccountUpdateSchema>;

export const bankAdjustmentSchema = z.object({
  account_type: z.enum(['bank', 'mfs']),
  account_id: z.number().int().positive(),
  branch: z.number().int().positive(),
  adjustment_type: z.enum(['charge', 'credit']),
  amount: z.coerce.number().positive({ message: 'Amount must be a positive number.' }),
  date: z.string().datetime({ message: 'Invalid date format.' }).optional(),
  notes: z.string().min(1, { message: 'Notes are required for any adjustment.' }),
});

export type BankAdjustmentPayload = z.infer<typeof bankAdjustmentSchema>;

export const centralCashSchema = z.object({
  name: z.string().min(1, { message: "Account name is required." }),
  location: z.string().min(1, { message: "Location is required." }),
});

export type CentralCashPayload = z.infer<typeof centralCashSchema>;

export const centralCashUpdateSchema = centralCashSchema.partial();
export type CentralCashUpdatePayload = z.infer<typeof centralCashUpdateSchema>;
