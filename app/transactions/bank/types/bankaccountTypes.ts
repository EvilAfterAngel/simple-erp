// app/transactions/bank-accounts/types/bankaccountTypes.ts

export interface Bank {
    id: number;
    name: string;
}

export interface BankAccount {
    id: number;
    bank: number;
    bank_details?: Bank;
    account_name: string;
    account_number: string;
    balance: string;
    is_default_clearing_account: boolean;
}

// Generic Paginated Response Interface
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface BankAccountCreatePayload {
  account_name: string;
  account_number: string;
  bank: number;
  is_default_clearing_account?: boolean;
}

export interface BankAccountUpdatePayload {
    account_name?: string;
    account_number?: string;
    bank?: number;
    is_default_clearing_account?: boolean;
}

export interface MFSAccount {
    id: number;
    provider_name: string;
    account_number: string;
    balance: string;
}

export type CashAccount = {
  id: number; // Changed to number, based on your JSON
  bank_details: {
    id: number; // Changed to number
    name: string;
  };
  account_name: string;
  account_number: string;
  balance: string; // Balance is a string in your JSON
  is_default_clearing_account: boolean;
  bank: number; // Changed to number
};

export interface PettyCashAccount {
    id: number;
    branch_name: string;
    balance: string;
}

export interface PaymentType {
    id: number;
    name: string;
}

export interface CentralCash {
  id: number;
  name: string;
  location: string;
  balance: string;
}

export interface BankAdjustmentPayload {
  account_type: 'bank' | 'mfs';
  account_id: number;
  branch: number;
  adjustment_type: 'charge' | 'credit';
  amount: number | string; // Allow string from form input
  date?: string; // ISO 8601 string format
  notes: string;
}

export interface Transaction {
    id: number;
    branch: number;
    user: number;
    date: string;
    amount: string;
    transaction_type: string;
    payment_type: number;
    notes: string;
}

