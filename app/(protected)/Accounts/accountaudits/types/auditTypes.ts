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
  id: string | number;
  type: string;
  str: string;
  // GenericObjectDetails doesn't have branch property
}

export interface TransactionForAudit {
  id: string;
  branch: { id: number; name: string };
  user: number | null;
  date: string;
  amount: string;
  transaction_type: 'sale' | 'refund' | 'supplier_payment' | 'expense' | 'income' | 'bank_charge' | 'bank_credit' | 'delivery_income';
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
  branch: string; // This is a branch name (string)
  user: string;
  date: string;
  amount: string;
  from_account: string;
  to_account: string;
  notes: string | null;
}

// Type guards for runtime type checking
export function isTransactionForAudit(obj: any): obj is TransactionForAudit {
  return obj && typeof obj === 'object' && 'transaction_type' in obj;
}

export function isAccountTransferForAudit(obj: any): obj is AccountTransferForAudit {
  return obj && typeof obj === 'object' && 'from_account' in obj && 'to_account' in obj;
}

export function isGenericObjectDetails(obj: any): obj is GenericObjectDetails {
  return obj && typeof obj === 'object' && 'type' in obj && 'str' in obj && !('branch' in obj);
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
  object_id: string;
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