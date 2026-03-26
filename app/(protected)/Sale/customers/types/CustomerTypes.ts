// app/(protected)/Sale/customers/types/CustomerTypes.ts
import { z } from 'zod';
import { InvoiceItem } from '../../invoice/types/invoiceType';
import { Exchange } from '../../Exchange/types/types';
import { Return } from '../../SOCL/types/types';

// --- SCHEMAS (keep as is, they're good) ---
export const customerCreateSchema = z.object({
  title: z.string().nullable(),
  customer_name: z.string().min(1, 'Customer name is required'),
  phone_number1: z.string().min(1, 'Primary phone number is required'),
  phone_number2: z.string().nullable(),
  address: z.string().min(1, 'Address is required'),
  post_code: z.string().nullable(),
  city: z.string().nullable(),
  house_or_flat_no: z.string().nullable(),
  is_active: z.boolean().default(true),
});

export const customerCreateSchemaStrict = z.object({
  title: z.union([z.string(), z.null()]),
  customer_name: z.string().min(1, 'Customer name is required'),
  phone_number1: z.string().min(1, 'Primary phone number is required'),
  phone_number2: z.union([z.string(), z.null()]),
  address: z.string().min(1, 'Address is required'),
  post_code: z.union([z.string(), z.null()]),
  city: z.union([z.string(), z.null()]),
  house_or_flat_no: z.union([z.string(), z.null()]),
  is_active: z.boolean().default(true),
});

// --- UPDATED INTERFACES ---

export interface Customer {
  customer_created_at: string;
  id: number;
  title: string | null;
  customer_name: string;
  phone_number1: string;
  phone_number2: string | null;
  address: string;
  post_code: string | null;
  city: string | null;
  house_or_flat_no: string | null;
  
  // Financial fields (keep as strings for decimal precision)
  customer_balance: string;
  total_purchased: string;
  total_paid: string;
  total_due: string;
  
  // Audit fields (enhanced)
  created_at: string;  // Renamed from customer_created_at for consistency
  updated_at: string;  // Renamed from customer_updated_at
  created_by: {
    id: number;
    email: string;
    full_name?: string;
  } | null;
  updated_by: {
    id: number;
    email: string;
    full_name?: string;
  } | null;
  created_by_email: string | null;  // Keep for backward compatibility
  updated_by_email: string | null;  // Keep for backward compatibility
  
  // Status fields
  is_active: boolean;
  deleted_at: string | null;  // New field
}

export interface MinimalUser {
  id: number;
  email: string;
  full_name?: string;
  emp_id?: string;
}

export interface CustomerPaymentDetailType {
  id: number;
  invoice: {
    id: number;
    invoice_number: string;
  } | null;
  invoice_number_archived: string | null;  // New field
  customer: number;
  customer_name?: string;  // For display
  transaction_type: 'purchased' | 'exchanged' | 'returned' | 'payment' | 'cancelled';  // Added 'cancelled'
  amount_paid: string;
  amount_due: string;
  return_amount: string | null;
  return_reason: string | null;
  payment_date: string;  // This is created_at
  created_at: string;    // New explicit field
  updated_at: string;    // New field
  created_by: MinimalUser | null;
  updated_by: MinimalUser | null;
}

export interface Transaction {
  id: number;
  transaction_id?: string;  // Maybe different from id
  reference_number?: string | null;
  date: string;  // Transaction date
  created_at: string;  // Creation timestamp
  updated_at: string;  // Last update timestamp
  amount: string;
  transaction_type: 'sale' | 'refund' | 'supplier_payment' | 'expense' | 'income' | 
                    'bank_charge' | 'bank_credit' | 'delivery_income';
  notes: string | null;
  has_balance_updated: boolean;
  
  // Status fields
  is_reconciled?: boolean;
  reconciliation_date?: string | null;
  approved_by?: MinimalUser | null;
  approved_at?: string | null;
  rejection_reason?: string | null;
  
  // Source object tracking
  content_type_model: string;
  source_object_id: number;
  source_object_display?: {
    id: number;
    amount: string;
    payment_type: number;
    payment_date: string;
    invoice: {
      id: number;
      invoice_number: string;
    };
  };
  
  // Payment details
  cheque_number: string | null;
  cheque_status: string | null;
  payment_type: { 
    id: number; 
    name: string;
  };
  
  // Account details (keep as is)
  bank_account: any | null;
  mfs_account: any | null;
  cash_account: {
    id: number;
    balance: string;
    branch_details: {
      id: number;
      name: string;
    };
    branch_name: string;
  } | null;
  petty_cash_account: any | null;
  project_account: any | null;
  supplier_details: any | null;
  
  // Branch and user (enhanced)
  branch: { 
    id: number; 
    name: string;
    phone_number: string;
    address: string;
  };
  user: MinimalUser;  // Changed to use MinimalUser
}

export interface InvoiceHistoryItem {
  id: number;
  invoice_number: string;
  invoice_date: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  
  // Financial fields
  adjusted_total_amount: string;
  delivery_charge: string;  // New field
  delivery_status: 'NONE' | 'PAID_BY_CUSTOMER' | 'PAID_BY_BRANCH' | 'FREE';  // New field
  
  // Relationships
  branch: {  // New field
    id: number;
    name: string;
  };
  customer: {  // New field - basic customer info
    id: number;
    name: string;
    phone: string;
  };
  
  // Audit fields
  created_at: string;
  updated_at: string;
  created_by: MinimalUser | null;
  
  // Status
  is_active: boolean;
  deleted_at: string | null;
}

// Add this new interface for invoice payments
export interface InvoicePayment {
  id: number;
  amount: string;
  payment_date: string;
  payment_type: {
    id: number;
    name: string;
  };
  account_details?: {
    type: 'bank' | 'mfs' | 'cash';
    name: string;
    number?: string;
  };
  created_by: MinimalUser | null;
}

// Add this for refund receipts
export interface RefundReceipt {
  id: number;
  receipt_number: string;
  amount: string;
  issued_at: string;
  payment_type_name: string;
  refund_method: 'original' | 'cash' | 'adjust_due';
  issued_by: MinimalUser | null;
}

// Keep your pagination interfaces
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface PaginatedInvoices extends PaginatedResponse<InvoiceHistoryItem> {}
export interface PaginatedTransactions extends PaginatedResponse<Transaction> {}

// Add this for invoice detail view if needed
export interface InvoiceDetail extends InvoiceHistoryItem {
  items: InvoiceItem[];
  payments: InvoicePayment[];
  refunds: RefundReceipt[];
  returns: Return[];
  exchanges: Exchange[];
  notes?: string;
  customer_balance_at_time?: string;
}

// Keep your payload types
export type CreateCustomerPayload = z.infer<typeof customerCreateSchemaStrict>;
export type UpdateCustomerPayload = Partial<CreateCustomerPayload>;