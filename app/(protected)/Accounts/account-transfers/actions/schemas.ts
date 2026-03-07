//app\transactions\account-transfers\actions\schemas.ts
import { z } from 'zod';
import { VALID_ACCOUNT_TYPES } from '../types/AllAccounts.types';

// Zod schema for account type validation
export const accountTypeSchema = z.enum(VALID_ACCOUNT_TYPES);


// --- Simplified Workflows ---
export const createExpenseSchema = z.object({
  branch: z.coerce.number().min(1, "Branch is required."),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0."),
  notes: z.string().optional().nullable(),
  payment_type_name: z.string().min(1, "Payment type name is required."),
  account_identifier: z.string().min(1, "Account identifier is required."),
});
export type CreateExpensePayload = z.infer<typeof createExpenseSchema>;

export const createIncomeSchema = z.object({
  branch: z.coerce.number().min(1, "Branch is required."),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0."),
  notes: z.string().optional().nullable(),
  payment_type_name: z.string().min(1, "Payment type name is required."),
  account_identifier: z.string().min(1, "Account identifier is required."),
});
export type CreateIncomePayload = z.infer<typeof createIncomeSchema>;

// --- Full Transaction ---
const baseTransactionSchema = z.object({
    branch: z.coerce.number().min(1, "Branch is required"),
    user: z.coerce.number().optional().nullable(),
    date: z.string().optional().nullable(),
    amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
    transaction_type: z.enum(['sale', 'refund', 'supplier_payment', 'expense', 'income']),
    payment_type: z.coerce.number().min(1, "Payment type is required"),
    supplier: z.coerce.number().optional().nullable(),
    bank_account: z.coerce.number().optional().nullable(),
    mfs_account: z.coerce.number().optional().nullable(),
    cash_account: z.coerce.number().optional().nullable(),
    petty_cash_account: z.coerce.number().optional().nullable(),
    cheque_number: z.string().optional().nullable(),
    cheque_status: z.enum(['pending', 'cleared', 'rejected']).optional().nullable(),
    notes: z.string().optional().nullable(),
    content_type: z.coerce.number().optional().nullable(),
    object_id: z.coerce.number().optional().nullable(),
});

const centralCashPayloadSchema = z.object({
  account_type: z.literal('Central Cash'),
  account_name: z.string().min(1, "Account name is required."),
});

const bankAccountPayloadSchema = z.object({
  account_type: z.literal('Bank Transfer'),
  account_name: z.string().min(1, "Account name is required."),
  // account_number is not needed for lookup by name
});

const mfsAccountPayloadSchema = z.object({
  account_type: z.literal('Mobile Payment'),
  account_number: z.string().min(1, "Account number is required."),
  provider_name: z.string().min(1, "Provider name is required."),
});

const cashAccountPayloadSchema = z.object({
  account_type: z.literal('Cash'),
});

const pettyCashAccountPayloadSchema = z.object({
  account_type: z.literal('Petty Cash'),
});

const projectFundPayloadSchema = z.object({
  account_type: z.literal('Project Fund'),
  account_name: z.string().min(1, "Project account name is required."),
});

const cardAccountPayloadSchema = z.object({
  account_type: z.literal('Card'),
  account_name: z.string().min(1, "Account name is required."),
});

const chequeAccountPayloadSchema = z.object({
  account_type: z.literal('Cheque'),
  account_name: z.string().min(1, "Account name is required."),
});

const accountPayloadSchema = z.discriminatedUnion('account_type', [
  cashAccountPayloadSchema,
  pettyCashAccountPayloadSchema,
  centralCashPayloadSchema,
  bankAccountPayloadSchema,
  mfsAccountPayloadSchema,
  projectFundPayloadSchema,
  cardAccountPayloadSchema,
  chequeAccountPayloadSchema,
]);

export const createTransactionSchema = baseTransactionSchema.refine(data => {
    const accountFields = [data.bank_account, data.mfs_account, data.cash_account, data.petty_cash_account];
    return accountFields.filter(field => field != null).length <= 1;
}, { 
    message: "You must select at most one payment source (Bank, MFS, Cash, or Petty Cash).", 
    path: ["bank_account"] 
});
export type CreateTransactionPayload = z.infer<typeof createTransactionSchema>;

export const updateTransactionSchema = baseTransactionSchema.partial().refine(data => {
    const accountFields = [data.bank_account, data.mfs_account, data.cash_account, data.petty_cash_account];
    const selectedAccounts = accountFields.filter(field => field !== undefined && field !== null).length;
    return selectedAccounts <= 1;
}, { 
    message: "You must select at most one payment source (Bank, MFS, Cash, or Petty Cash).", 
    path: ["bank_account"] 
});
export type UpdateTransactionPayload = z.infer<typeof updateTransactionSchema>;

// --- Other Schemas ---
export const createCentralCashDepositSchema = z.object({
    central_cash: z.coerce.number().min(1),
    amount: z.coerce.number().min(0.01),
    notes: z.string().optional().nullable(),
});
export type CreateCentralCashDepositPayload = z.infer<typeof createCentralCashDepositSchema>;

export const createCentralCashWithdrawalSchema = z.object({
    central_cash: z.coerce.number().min(1),
    amount: z.coerce.number().min(0.01),
    notes: z.string().optional().nullable(),
});
export type CreateCentralCashWithdrawalPayload = z.infer<typeof createCentralCashWithdrawalSchema>;

export const createBankAccountSchema = z.object({
    bank: z.coerce.number().min(1),
    account_name: z.string().min(1),
    account_number: z.string().min(1),
});
export type CreateBankAccountPayload = z.infer<typeof createBankAccountSchema>;

export const createMFSAccountSchema = z.object({
    provider_name: z.string().min(1),
    account_number: z.string().min(1),
});
export type CreateMFSAccountPayload = z.infer<typeof createMFSAccountSchema>;

export const createCashAccountSchema = z.object({ 
    branch: z.coerce.number().min(1) 
});
export type CreateCashAccountPayload = z.infer<typeof createCashAccountSchema>;

export const createPettyCashAccountSchema = z.object({ 
    branch: z.coerce.number().min(1) 
});
export type CreatePettyCashAccountPayload = z.infer<typeof createPettyCashAccountSchema>;

export const createAccountTransferSchema = z.object({
  branch_name: z.string().min(1, "Branch name is required"),
  user: z.number().int().positive("User ID is required"),
  amount: z.coerce.number().positive("Amount must be positive"),
  from_account: accountPayloadSchema,
  to_account: accountPayloadSchema,
  notes: z.string().optional(),
});

export type CreateAccountTransferPayload = z.infer<typeof createAccountTransferSchema>;

