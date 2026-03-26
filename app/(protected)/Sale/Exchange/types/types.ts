// app/(protected)/Sale/Exchange/types/types.ts

import { MinimalUser } from "@/app/(protected)/Settings/users/types/UserTypes";
import { Product as InventoryProduct } from "@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType";


// ============= BASE TYPES =============

export interface BaseModel {
  id: number;
  created_by?: number;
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

export interface MinimalBranch {
  id: number;
  name: string;
  phone_number: string;
  address: string;
}

export interface SimpleProduct {
  id: number;
  product_name: string;
  product_sku: string;
  current_selling_price?: number;
}

export interface SimpleInvoice {
  id: number;
  invoice_number: string;
  customer: MinimalCustomer;
}

// ============= INVOICE AND PRODUCT TYPES =============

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
  notes?: string;
}

// Represents an invoice in a search list
export interface InvoiceForExchange {
  id: number;
  invoice_number: string;
  invoice_date: string;
  customer: MinimalCustomer;
  total_amount: string;
  status?: string;
}

// Represents a full, detailed invoice object
export interface Invoice extends InvoiceForExchange {
  branch: MinimalBranch;
  items: InvoiceItem[];
  is_amendable: boolean; // The flag to switch between Amend and Exchange UI
  grand_total?: string;
  paid_amount?: string;
  due_amount?: string;
  delivery_status?: string;
  delivery_charge?: string;
  delivery_charge_paid?: string;
}

// Represents a product for selection in the search modal
export interface Product extends Omit<
  InventoryProduct,
  "current_selling_price"
> {
  current_selling_price: string | null; // Change from string to string | null
  total_stock_quantity: number;
}

// ============= EXCHANGE FEATURE TYPES =============

export type ExchangeStatus =
  | "pending_approval"
  | "approved"
  | "rejected"
  | "processed";

export interface Exchange extends BaseModel {
  invoice: SimpleInvoice;
  invoice_id?: number;
  returned_item: InvoiceItem;
  returned_item_id?: number;
  returned_quantity: number;
  new_product: SimpleProduct;
  new_product_id?: number;
  new_quantity: number;
  notes: string | null;
  status: ExchangeStatus;
  status_display: string;
  price_difference: string;
  approved_by?: number;
  approved_by_email: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  branch?: MinimalBranch;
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
  message?: string;
  data?: Exchange;
}

// ============= AMEND ORDER FEATURE TYPES =============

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

// ============= PAYMENT-RELATED TYPES =============

export interface PaymentType {
  id: number;
  name: string;
}

export interface BankAccount {
  id: number;
  account_name: string;
  account_number: string;
  bank_name?: string;
  bank_details?: {
    id: number;
    name: string;
  };
}

export interface MFSAccount {
  id: number;
  provider_name: string;
  account_number: string;
}

export interface CashAccount {
  id: number;
  balance: string;
  branch_name: string;
  branch_details?: {
    id: number;
    name: string;
  };
}

// ============= RESPONSE WRAPPERS =============

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
