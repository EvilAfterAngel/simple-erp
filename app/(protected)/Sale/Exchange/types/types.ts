// FILE: app/(protected)/Sale/Exchange/types/types.ts

// --- Base Types ---

export interface BaseModel {
  id: number;
  created_by_email?: string;
  created_at?: string;
  updated_at?: string;
}

export interface MinimalCustomer {
  id: number;
  customer_name: string;
  phone_number1: string;
  address: string;
  total_due: string;
}

export interface SimpleProduct {
  id: number;
  product_name: string;
  product_sku: string;
}

export interface SimpleInvoice {
  id: number;
  invoice_number: string;
  customer: MinimalCustomer;
}

// --- Invoice and Product Types ---

export interface InvoiceItem extends BaseModel {
  invoice: SimpleInvoice;
  product: SimpleProduct;
  quantity: number;
  returned_quantity: number;
  unit_cost: string;
  discount: string;
  tax: string;
  vat: string;
  total_price: string;
  payment_status: string;
  challan_item_status: string;
  can_be_returned: boolean;
  returnable_quantity: number;
}

// Represents an invoice in a search list.
export interface InvoiceForExchange {
  id: number;
  invoice_number: string;
  invoice_date: string;
  customer: MinimalCustomer;
  total_amount: string; 
}

// Represents a full, detailed invoice object.
export interface Invoice extends InvoiceForExchange {
    items: InvoiceItem[];
    is_amendable: boolean; // The flag to switch between Amend and Exchange UI
}

// Represents a product for selection in the search modal.
export interface Product {
    id: number;
    product_name: string;
    product_sku: string;
    current_selling_price: number;
    total_stock_quantity: number;
}


// --- Exchange Feature Types ---

export type ExchangeStatus = 'pending_approval' | 'approved' | 'rejected' | 'processed';

export interface Exchange extends BaseModel {
  invoice: SimpleInvoice;
  returned_item: InvoiceItem;
  returned_quantity: number;
  new_product: SimpleProduct;
  new_quantity: number;
  notes: string | null;
  status: ExchangeStatus;
  status_display: string;
  price_difference: string;
  approved_by_email: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
}

export interface ExchangeListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Exchange[];
}

export interface CreateExchangePayload {
  invoice_id: number;
  returned_item_id: number;
  returned_quantity: number;
  new_product_id: number;
  new_quantity: number;
  notes?: string;
}

export interface RejectExchangePayload {
  rejection_reason: string;
  notes?: string;
}

export interface ProcessExchangePayload {
  refund_payment_type_id?: number | null;
  refund_bank_account_id?: number | null;
  refund_mfs_account_id?: number | null;
  refund_cash_account_id?: number | null;
}

export interface ExchangeActionResponse {
  status: string;
}


// --- Amend Order Feature Types ---

export interface AmendInvoiceItemPayload {
    id?: number; // Present for existing items, absent for new ones
    product_id: number;
    quantity: number;
    discount: string;
}

export interface AmendPayload {
    items: AmendInvoiceItemPayload[];
    items_to_delete: number[];
}


// --- Shared Payment-related Types ---

export interface PaymentType {
  id: number;
  name: string;
}

export interface BankAccount {
  id: number;
  account_name: string;
  account_number: string;
}

export interface MFSAccount {
  id: number;
  provider_name: string;
  account_number: string;
}

export interface CashAccount {
  id: number;
  branch_name: string;
}