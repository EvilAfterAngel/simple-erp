// app\transactions\account-transfers\types\AllAccounts.types.ts

/** Valid account types for transfers that match Django serializer */
export const VALID_ACCOUNT_TYPES = [
  "Cash",           // CashAccount
  "Petty Cash",     // PettyCashAccount  
  "Central Cash",   // CentralCash
  "Bank Transfer",  // BankAccount
  "Mobile Payment",  // MFSAccount
  "Project Fund" // Project Fund
] as const;
// REMOVE "Card" and "Cheque" - these are payment types, not transfer accounts

export type ValidAccountType = typeof VALID_ACCOUNT_TYPES[number];

export const VALID_PAYMENT_TYPES = [
  "Cash",
  "Card",
  "Cheque",
  "Bank Transfer",
  "Mobile Payment",
  "Credit Card",
  "Cheque Deposits",
  "Bank Adjustment"
] as const;

export type ValidPaymentType = typeof VALID_PAYMENT_TYPES[number];

/** Enhanced AvailableAccount interface */
export interface AvailableAccount {
  id: number;
  balance: string;
  account_type: ValidAccountType;  // This should only use transfer account types
  account_type_display?: string;
  account_name: string;
  provider_name?: string;
  account_number?: string;
  branch_name?: string;
  branch?: number;
  branch_details?: {
    id: number;
    name: string;
  };
}

/** Represents an Account Audit record returned by the API */
export interface AccountAudit {
  id: number;
  user: string;
  content_type_model: string;
  content_object_details: any;
  object_id: number;
  action: 'created' | 'updated' | 'status_changed' | 'deleted';
  timestamp: string;
  changes: { [key: string]: any };
  content_type: number;
}

/** Represents a Central Cash holding record */
export interface CentralCash {
  id: number;
  name: string;
  location: string;
  balance: string;
}

export interface CentralCashDeposit {
  id: number;
  central_cash: number;
  user: number | null;
  date: string;
  amount: string;
  notes: string | null;
}

export interface CentralCashWithdrawal {
  id: number;
  central_cash: number;
  user: number | null;
  date: string;
  amount: string;
  notes: string | null;
}

export interface Bank {
  id: number;
  name: string;
}

export interface BankAccount {
  id: number;
  bank: number;
  account_name: string;
  account_number: string;
  balance: string;
}

export interface MFSAccount {
  id: number;
  provider_name: string;
  account_number: string;
  balance: string;
}

export interface CashAccount {
  branch_details: any;
  id: number;
  branch: number;
  balance: string;
  branch_name: string;
}

export interface PettyCashAccount {
  id: number;
  branch: number;
  balance: string;
  branch_name: string;
}

export interface PaymentType {
  id: number;
  name: string;
}

export interface AccountTransfer {
  id: number;
  branch: string;
  user: string;
  date: string;
  amount: string;
  notes: string | null;
  from_account: string;
  to_account: string;
}

/** Represents a simplified Transaction record */
export interface Transaction {
  id: number;
  branch: number;
  user: number | null;
  date: string;
  amount: string;
  transaction_type: 'sale' | 'refund' | 'supplier_payment' | 'expense' | 'income';
  payment_type: number;
  supplier: number | null;
  bank_account: number | null;
  mfs_account: number | null;
  cash_account: number | null;
  petty_cash_account: number | null;
  cheque_number: string | null;
  cheque_status: 'pending' | 'cleared' | 'rejected' | null;
  notes: string | null;
  has_balance_updated: boolean;
  content_type: number | null;
  object_id: number | null;
  content_type_model: string | null;
  source_object_id: number | null;
  source_object_display: any;
}

/** Payload for creating a Central Cash Deposit */
export interface CreateCentralCashDepositPayload {
  central_cash: number;
  amount: number;
  notes?: string;
}

/** Payload for creating a Central Cash Withdrawal */
export interface CreateCentralCashWithdrawalPayload {
  central_cash: number;
  amount: number;
  notes?: string;
}

/** Payload for creating/updating a Bank Account */
export interface CreateBankAccountPayload {
  bank: number;
  account_name: string;
  account_number: string;
}

/** Payload for creating/updating an MFS Account */
export interface CreateMFSAccountPayload {
  provider_name: string;
  account_number: string;
}

/** Payload for creating/updating a Cash Account */
export interface CreateCashAccountPayload {
  branch: number;
}

/** Payload for creating/updating a Petty Cash Account */
export interface CreatePettyCashAccountPayload {
  branch: number;
}

export type AccountTransferAccount = 
  | { account_type: 'Cash' }
  | { account_type: 'Petty Cash' }
  | { account_type: 'Central Cash'; account_name: string }
  | { account_type: 'Bank Transfer'; account_name: string; account_number?: string }
  | { account_type: 'Mobile Payment'; account_number: string; provider_name: string }
  | { account_type: 'Project Fund'; account_name: string };

/** Payload for creating an Account Transfer */
export interface CreateAccountTransferPayload {
  branch_name: string;
  user: number;
  amount: number;
  from_account: AccountTransferAccount;
  to_account: AccountTransferAccount;
  notes?: string;
}

/** Payload for creating a Transaction */
export interface CreateTransactionPayload {
  branch: number;
  user?: number;
  date?: string;
  amount: number;
  transaction_type: 'sale' | 'refund' | 'supplier_payment' | 'expense' | 'income';
  payment_type: number;
  supplier?: number;
  bank_account?: number;
  mfs_account?: number;
  cash_account?: number;
  petty_cash_account?: number;
  cheque_number?: string;
  cheque_status?: 'pending' | 'cleared' | 'rejected';
  notes?: string;
  content_type?: number;
  object_id?: number;
}

/** Payload for creating a simplified Expense record */
export interface CreateExpensePayload {
  branch: number;
  amount: number;
  notes?: string;
  payment_type_name: string;
  account_identifier: string;
}

/** Payload for creating a simplified Income record */
export interface CreateIncomePayload {
  branch: number;
  amount: number;
  notes?: string;
  payment_type_name: string;
  account_identifier: string; 
}

export type TAccountContext = 'income' | 'expense' | 'supplier_payment';

/** Standard paginated response structure from the API. */
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}