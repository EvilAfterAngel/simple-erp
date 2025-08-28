// app/transactions/payment-transaction/types/payment-transaction-types.ts


// =============================================================================
// NESTED TYPES FOR THE 'source_object_display' GENERIC FOREIGN KEY
// =============================================================================

/**
 * Represents a simplified PettyCashExpense object when nested inside a Transaction.
 */
export interface PettyCashExpenseForGFK {
  id: number;
  name: string;
  amount: string;
  date: string;
  branch: number;
}

/**
 * Represents a simplified InvoicePayment object when nested inside a Transaction.
 */
export interface InvoicePaymentForGFK {
  id: number;
  amount: string;
  payment_type: number;
  payment_date: string;
  invoice: number;
}

/**
 * Represents a simplified PurchasePayment object when nested inside a Transaction.
 */
export interface PurchasePaymentForGFK {
  id: number;
  amount: string;
  payment_type: number;
  payment_date: string;
  purchase_order: number;
}

/**
 * A union of all possible shapes for the source_object_display field.
 * It can also be a simple string as a fallback.
 */
export type SourceObjectDisplay =
  | PettyCashExpenseForGFK
  | InvoicePaymentForGFK
  | PurchasePaymentForGFK
  | string;


// =============================================================================
// PRIMARY TRANSACTION TYPE
// =============================================================================

/**
 * Represents a single financial Transaction record from the API.
 */
export interface Transaction {
  id: number;
  branch: number;
  user: number | null;
  date: string; // ISO 8601 format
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

// =============================================================================
// API RESPONSE TYPES
// =============================================================================

/**
 * Represents the paginated response for a list of Transaction records.
 */
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type PaginatedTransactionResponse = PaginatedResponse<Transaction>;