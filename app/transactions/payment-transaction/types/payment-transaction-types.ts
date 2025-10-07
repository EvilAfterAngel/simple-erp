// app/transactions/payment-transaction/types/payment-transaction-types.ts

export interface PettyCashExpenseForGFK {
  id: number;
  name: string;
  amount: string;
  date: string;
  branch: number;
}

export interface InvoicePaymentForGFK {
  id: number;
  amount: string;
  payment_type: number;
  payment_date: string;
  invoice: number;
}

export interface PurchasePaymentForGFK {
  id: number;
  amount: string;
  payment_type: number;
  payment_date: string;
  purchase_order: number;
}

export type SourceObjectDisplay =
  | PettyCashExpenseForGFK
  | InvoicePaymentForGFK
  | PurchasePaymentForGFK
  | string;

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
  content_type_model: string | null;
  source_object_id: number | null;
  source_object_display: SourceObjectDisplay | null;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type PaginatedTransactionResponse = PaginatedResponse<Transaction>;