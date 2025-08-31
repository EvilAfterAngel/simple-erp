// app/pos/invoice/types/invoiceType.ts

import { Product } from "@/app/inventory/products/ProductTypes/ProductType";

// These reflect the Minimal...Serializer output from DRF.
export interface MinimalUser {
  id: number;
  emp_id: string;
  email: string;
  full_name: string;
}

export interface MinimalCustomer {
  id: number;
  customer_name: string;
  phone_number1: string;
  address: string;
}

export interface MinimalBranch {
  phone_number: number;
  id: number;
  name: string;
  address: string;
}

// --- Main Invoice Type ---
// CORRECTED: This now perfectly matches the InvoiceSerializer output.
export interface Invoice {
  description: string;
  id: number;
  invoice_number: string;
  invoice_date: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  
  // These are now nested objects for reading data (GET requests)
  customer: MinimalCustomer;
  branch: MinimalBranch;
  created_by: MinimalUser;

  // Calculated fields from the serializer
  total_amount: string;
  paid_amount: string;
  due_amount: string;

  // Timestamps and user info
  created_at: string;
  updated_at: string;
}

// This interface was already correct and matches the backend model. No changes needed.
export interface InvoiceItem {
  id: number;
  invoice: number;
  product: Product;
  quantity: number;
  unit_cost: string;
  discount: string; 
  tax: string;
  vat: string;
  total_price: string;
  payment_type: string;
  payment_status: string;
  challan_item_status?: string;
  created_by_email?: string;
  product_name?: string; // This is a helpful addition for UI, often added in frontend logic.
}

// --- API Response Types ---
// These are correct.
export interface InvoiceListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Invoice[];
}

export interface InvoiceItemListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: InvoiceItem[];
}

// This "merged" type is perfect for UI components. It was already correct.
export interface DetailedInvoice extends Invoice {
  items: InvoiceItem[];
}

// --- API Payload Types (for POST/PATCH requests) ---

// CORRECTED: The keys now match the `source` arguments in the serializer (`customer_id`, `branch_id`).
export interface CreateInvoicePayload {
  customer_id: number; // Changed from 'customer'
  branch_id: number;   // Changed from 'shop'
}

// CORRECT: An empty interface is correct if you don't allow direct field updates on the main invoice.
export interface UpdateInvoicePayload {}

// CORRECT: These payloads match the backend for creating/updating line items.
export interface CreateInvoiceItemPayload {
  invoice: number;
  product_id: number;
  quantity: number;
  discount?: string;
  tax?: string;
  vat?: string;
}

export interface UpdateInvoiceItemPayload {
  quantity?: number;
  discount?: string;
  tax?: string;
  vat?: string;
}

// --- Payment Related Types ---
// CORRECT: This is a generic paginated response type.
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

// CORRECT: These types for fetching payment options are good.
export interface PaymentType {
  id: number;
  name: string;
}

export interface BankAccount {
  id: number;
  account_name: string;
  account_number: string;
  bank_details: {
    id: number;
    name: string;
  };
}

export interface MFSAccount {
  id: number;
  provider_name: string; // e.g., bKash, Nagad
  account_number: string;
}

export interface CashAccount {
  id: number;
  balance: string;
  branch_details: {
    id: number;
    name: string;
  };
}

// CORRECT: This payload for creating a payment is perfect. It matches the serializer and model validation.
export interface CreateInvoicePaymentPayload {
  invoice: number;
  amount: string;
  payment_type: number; // ID of the PaymentType
  bank_account?: number | null;
  mfs_account?: number | null;
  cash_account?: number | null;
}