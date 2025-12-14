// FILE: app/(protected)/Sale/invoice/types/invoiceType.ts

import { Product } from "@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType";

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
  total_due: string;
}

export interface MinimalBranch {
  id: number;
  name: string;
  phone_number: string;
  address: string;
}

export interface MinimalReturn {
  id: number;
  quantity: number;
  product_name: string;
  status: 'pending_approval' | 'approved' | 'rejected' | 'processed';
  total_returned_value: string;
  return_date: string;
}

export interface MinimalInvoicePayment {
  amount: string;
  payment_type_name: string;
  payment_date: string;
}

export interface SimpleInvoice {
  id: number;
  invoice_number: string;
  customer: MinimalCustomer;
}

export interface InvoiceItem {
  invoice: SimpleInvoice;
  payment_type: string;
  id: number;
  product: Product;
  quantity: number;
  returned_quantity: number;
  unit_cost: string;
  discount: string;
  total_price: string;
  payment_status: string;
  challan_item_status: string;
  can_be_returned: boolean;
  returnable_quantity: number;
}

export interface Invoice {
  delivery_status: string;
  delivery_charge: number;
  id: number;
  invoice_number: string;
  invoice_date: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  customer: MinimalCustomer;
  branch: MinimalBranch;
  created_by: MinimalUser;
  created_at: string;
  notes: string;
  
  total_amount: string;
  original_total_amount: string;
  returned_amount: string;
  adjusted_total_amount: string;
  paid_amount: string;
  due_amount: string;
  
  items: InvoiceItem[];
  returns: MinimalReturn[];
  payment_details: MinimalInvoicePayment[]; // New field
}

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface InvoiceListResponse extends PaginatedResponse<Invoice> {}
export interface InvoiceItemListResponse extends PaginatedResponse<InvoiceItem> {}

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
  provider_name: string;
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

export interface CreateInvoicePaymentPayload {
  invoice: number;
  amount: string;
  payment_type: number;
  bank_account?: number | null;
  mfs_account?: number | null;
  cash_account?: number | null;
}

export type CreateInvoiceItemSubPayload = {
    product_id: number;
    quantity: number;
    discount?: string;
    tax?: string;
    vat?: string;
}

export type CreateInvoiceWithItemsPayload = {
    customer_id: number;
    branch_id: number;
    notes?: string;
    items: CreateInvoiceItemSubPayload[];
};

export type CreateInvoiceItemPayload = {
  invoice: number;
  product_id: number;
  quantity: number;
  discount?: string;
  tax?: string;
  vat?: string;
};

export type UpdateInvoiceItemPayload = {
  quantity?: number;
  discount?: string;
  tax?: string;
  vat?: string;
};