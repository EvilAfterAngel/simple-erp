// app\transactions\account-transfers\types\AllAccounts.types.ts

export const VALID_ACCOUNT_TYPES = [
  "Cash",
  "Petty Cash",
  "Central Cash",
  "Bank Transfer",
  "Card",
  "Cheque",
  "Mobile Payment",
  "Project Fund"
] as const;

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

export interface AvailableAccount {
  id: number;
  balance: string;
  account_type: ValidAccountType;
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

export interface AccountAudit {
  id: number;
  user: string;
  content_type_model: string;
  content_object_details: any;
  object_id: string;
  action: 'created' | 'updated' | 'status_changed' | 'deleted';
  timestamp: string;
  changes: { [key: string]: any };
  content_type: number;
}

export interface CentralCash {
  id: number;
  name: string;
  location: string;
  balance: string;
  is_active: boolean;
}

export interface CentralCashDeposit {
  id: number;
  central_cash: number;
  central_cash_name: string;
  user: number | null;
  user_email: string;
  date: string;
  amount: string;
  notes: string | null;
}

export interface CentralCashWithdrawal {
  id: number;
  central_cash: number;
  central_cash_name: string;
  user: number | null;
  user_email: string;
  date: string;
  amount: string;
  notes: string | null;
}

export interface Bank {
  id: number;
  name: string;
  is_active: boolean;
}

export interface BankAccount {
  id: number;
  bank: number;
  bank_details?: Bank;
  account_name: string;
  account_number: string;
  balance: string;
  is_default_clearing_account: boolean;
  is_active: boolean;
}

export interface MFSAccount {
  id: number;
  provider_name: string;
  account_number: string;
  balance: string;
  is_active: boolean;
}

export interface CashAccount {
  id: number;
  branch: number;
  branch_name: string;
  balance: string;
  branch_details?: {
    id: number;
    name: string;
  };
}

export interface PettyCashAccount {
  id: number;
  branch: number;
  branch_name: string;
  balance: string;
}

export interface PaymentType {
  id: number;
  name: string;
}

export interface AccountTransfer {
  id: number;
  branch: number;
  branch_name: string;
  user: string;
  date: string;
  amount: string;
  notes: string | null;
  from_account_id: number;
  from_account_type: string;
  from_account_display: string;
  to_account_id: number;
  to_account_type: string;
  to_account_display: string;
}

export interface Transaction {
  id: string;
  branch: {
    id: number;
    name: string;
  };
  user: {
    id: number;
    email: string;
  } | null;
  date: string;
  amount: string;
  transaction_type: 'sale' | 'refund' | 'supplier_payment' | 'expense' | 'income' | 'bank_charge' | 'bank_credit' | 'delivery_income';
  payment_type: {
    id: number;
    name: string;
  };
  supplier_details: string | null;
  bank_account: BankAccount | null;
  mfs_account: MFSAccount | null;
  cash_account: CashAccount | null;
  petty_cash_account: PettyCashAccount | null;
  project_account: any | null;
  cheque_number: string | null;
  cheque_status: 'pending' | 'cleared' | 'rejected' | null;
  notes: string | null;
  has_balance_updated: boolean;
  content_type_model: string | null;
  source_object_id: string | null;
  source_object_display: any;
}

export interface CreateCentralCashDepositPayload {
  central_cash: number;
  amount: number;
  notes?: string;
}

export interface CreateCentralCashWithdrawalPayload {
  central_cash: number;
  amount: number;
  notes?: string;
}

export interface CreateBankAccountPayload {
  bank: number;
  account_name: string;
  account_number: string;
  is_default_clearing_account?: boolean;
}

export interface CreateMFSAccountPayload {
  provider_name: string;
  account_number: string;
}

export interface CreateCashAccountPayload {
  branch: number;
}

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

export interface CreateAccountTransferPayload {
  branch_name: string;
  user: number;
  amount: number;
  from_account: AccountTransferAccount;
  to_account: AccountTransferAccount;
  notes?: string;
}

export interface CreateTransactionPayload {
  branch_id: number;
  user_id?: number;
  date?: string;
  amount: number;
  transaction_type: string;
  payment_type_id: number;
  supplier?: number;
  bank_account?: number;
  mfs_account?: number;
  cash_account?: number;
  petty_cash_account?: number;
  project_account?: number;
  cheque_number?: string;
  cheque_status?: string;
  notes?: string;
}

export interface CreateExpensePayload {
  branch: number;
  amount: number;
  notes?: string;
  payment_type_name: string;
  account_identifier: string;
}

export interface CreateIncomePayload {
  branch: number;
  amount: number;
  notes?: string;
  payment_type_name: string;
  account_identifier: string; 
}

export interface BankAdjustmentPayload {
  account_type: 'bank' | 'mfs';
  account_id: number;
  branch: number;
  adjustment_type: 'charge' | 'credit';
  amount: number;
  notes: string;
  date?: string;
}

export type TAccountContext = 'income' | 'expense' | 'supplier_payment';

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}