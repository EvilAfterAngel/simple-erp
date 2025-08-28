// app\transactions\accountaudits\types\auditTypes.ts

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

export interface GenericObjectDetails {
  id: number;
  type: string;
  str: string;
}

export interface TransactionForAudit {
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
  source_object:
    | PettyCashExpenseForGFK
    | InvoicePaymentForGFK
    | PurchasePaymentForGFK
    | GenericObjectDetails
    | null;
}

export interface AccountTransferForAudit {
  id: number;
  branch: string;
  user: string;
  date: string;
  amount: string;
  from_account: string;
  to_account: string;
  notes: string | null;
}

export type AuditedObjectDetails =
  | TransactionForAudit
  | AccountTransferForAudit
  | GenericObjectDetails
  | null;

export interface AccountAudit {
  id: number;
  user: string | null;
  content_type_model: string;
  object_id: number;
  action: 'created' | 'updated' | 'status_changed' | 'deleted';
  timestamp: string;
  changes: Record<string, any> | null;
  content_object_details: AuditedObjectDetails;
  content_type: number;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type PaginatedAccountAuditResponse = PaginatedResponse<AccountAudit>;
