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
}

export interface TransactionForAudit {
  id: string;
  branch: { id: number; name: string; phone_number?: string; address?: string }; // Updated to match JSON
  user: { id: number; email: string; full_name: string } | null; // Updated to match JSON
  date: string;
  amount: string;
  transaction_type: 'sale' | 'refund' | 'supplier_payment' | 'expense' | 'income' | 'bank_charge' | 'bank_credit' | 'delivery_income';
  payment_type: { id: number; name: string };
  supplier_details: string | null;
  bank_account: any | null; 
  mfs_account: any | null;
  cash_account: any | null;
  petty_cash_account: any | null;
  cheque_number: string | null;
  cheque_status: 'pending' | 'cleared' | 'rejected' | null;
  notes: string | null;
  has_balance_updated: boolean;
  content_type_model: string | null;
  source_object_id: string | null;
  source_object_display: any;
}

export interface AccountTransferForAudit {
  id: number;
  branch: number;       // The ID
  branch_name: string;  // The actual name
  user: string;
  date: string;
  amount: string;
  from_account_id: number;
  from_account_type: string;
  from_account_display: string;
  to_account_id: number;
  to_account_type: string;
  to_account_display: string;
  notes: string | null;
}

// Type guards for runtime type checking
export function isTransactionForAudit(obj: any): obj is TransactionForAudit {
  return obj && typeof obj === 'object' && 'transaction_type' in obj && 'branch' in obj && typeof obj.branch === 'object';
}

export function isAccountTransferForAudit(obj: any): obj is AccountTransferForAudit {
  return obj && typeof obj === 'object' && 'from_account_display' in obj;
}

export function isGenericObjectDetails(obj: any): obj is GenericObjectDetails {
  return obj && typeof obj === 'object' && 'str' in obj && !('transaction_type' in obj);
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