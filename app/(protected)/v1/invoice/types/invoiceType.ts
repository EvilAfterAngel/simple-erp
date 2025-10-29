// app/v1/invoice/types/invoiceType.ts

import { Product } from "@/app/(protected)/v2/product-catalogs/ProductTypes/ProductType";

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
  phone_number: string;
  id: number;
  name: string;
  address: string;
}
export interface Invoice {
  items: any;
  description: string;
  id: number;
  invoice_number: string;
  invoice_date: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  customer: MinimalCustomer;
  branch: MinimalBranch;
  created_by: MinimalUser;
  total_amount: string;
  paid_amount: string;
  due_amount: string;
  created_at: string;
  updated_at: string;
}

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
  product_name?: string;
}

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

export interface DetailedInvoice extends Invoice {
  items: InvoiceItem[];
}

export interface CreateInvoicePayload {
  customer_id: number;
  branch_id: number;
  notes?: string;
}

export interface UpdateInvoicePayload {}

export interface CreateInvoiceItemPayload {
  invoice: number;
  product_id: number;
  quantity: number;
  discount: string;
  tax: string;
  vat: string;
}

export interface UpdateInvoiceItemPayload {
  quantity?: number;
  discount?: string;
  tax?: string;
  vat?: string;
}

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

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

export interface CreateInvoicePaymentPayload {
  invoice: number;
  amount: string;
  payment_type: number;
  bank_account?: number | null;
  mfs_account?: number | null;
  cash_account?: number | null;
}

export interface InvoiceListFilters {
  search?: string;
  status?: string;
  customer?: number;
  branch?: number;
  ordering?: string;
  page?: number;
  page_size?: number;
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
}

export interface InvoiceForReturn {
  id: number;
  invoice_number: string;
  invoice_date: string;
  status: string;
  created_by?: {
    id: number;
    emp_id: string;
    email: string;
    full_name: string;
  };
  customer?: {
    id: number;
    customer_name: string;
    phone_number1: string;
    address: string;
    total_due: string;
  };
  branch: {
    id: number;
    name: string;
    phone_number: string;
    address: string;
  };
  total_amount: number;
  paid_amount: number;
  due_amount: number;
  notes: string;
  items?: Array<{
    id: number;
    invoice?: any;
    product?: {
      id: number;
      product_sku: string;
      product_name: string;
    };
    quantity: number;
    unit_cost: string;
    discount: string;
    tax: string;
    vat: string;
    total_price: string;
    payment_methods: any;
    payment_status: string;
    challan_item_status: string;
    can_be_returned: boolean;
  }>;
}

export interface InvoiceItemForExchange {
  id: number;
  product: {
    id: number;
    product_name: string;
    product_sku?: string;
  };
  quantity: number;
  unit_cost: string;
  total_price: string;
  invoice: {
    id: number;
    invoice_number: string;
    customer: {
      id: number;
      customer_name: string;
    };
  };
}