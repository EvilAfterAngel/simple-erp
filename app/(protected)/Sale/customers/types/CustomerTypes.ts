// app\(protected)\Sale\customers\types\CustomerTypes.ts
import { z } from 'zod';

// Fix: Use a more explicit schema that matches the exact form structure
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

// Alternative approach if the above still causes issues:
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

export interface Customer {
  id: number;
  title: string | null;
  customer_name: string;
  phone_number1: string;
  phone_number2: string | null;
  address: string;
  post_code: string | null;
  city: string | null;
  house_or_flat_no: string | null;
  customer_balance: string;
  total_purchased: string;
  total_paid: string;
  total_due: string;
  customer_created_at: string;
  customer_updated_at: string;
  is_active: boolean;
  created_by_email: string | null;
}

export type CreateCustomerPayload = {
  title: string | null;
  customer_name: string;
  phone_number1: string;
  phone_number2: string | null;
  address: string;
  post_code: string | null;
  city: string | null;
  house_or_flat_no: string | null;
  is_active: boolean;
};

export type UpdateCustomerPayload = Partial<CreateCustomerPayload>;

// Renamed from Transaction to CustomerPaymentDetailType
export interface CustomerPaymentDetailType {
  id: number;
  invoice: {
    id: number;
    invoice_number: string;
  };
  customer: number;
  transaction_type: 'purchased' | 'exchanged' | 'returned' | 'payment';
  amount_paid: string;
  amount_due: string;
  return_amount: string | null;
  return_reason: string | null;
  payment_date: string;
}

// New Transaction interface to represent the backend's Transaction model
export interface Transaction {
  id: number;
  date: string;
  amount: string;
  transaction_type: 'sale' | 'refund' | 'supplier_payment' | 'expense' | 'income' | 'bank_charge' | 'bank_credit' | 'delivery_income';
  notes: string | null;
  has_balance_updated: boolean;
  content_type_model: string;
  source_object_id: number;
  source_object_display?: {
    id: number;
    amount: string;
    payment_type: number;
    payment_date: string;
    invoice: { // This is now an object
      id: number;
      invoice_number: string;
    };
  };
  cheque_number: string | null;
  cheque_status: string | null;
  branch: { 
    id: number; 
    name: string;
    phone_number: string;
    address: string;
  };
  user: { 
    id: number; 
    emp_id: string;
    email: string; 
    full_name: string;
  };
  payment_type: { 
    id: number; 
    name: string;
  };
  supplier_details: any | null;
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
}

export interface InvoiceHistoryItem {
  id: number;
  invoice_number: string;
  invoice_date: string;
  status: string;
  // --- [FIX] ---
  // Use adjusted_total_amount which is the correct current value of the invoice
  adjusted_total_amount: string; 
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface PaginatedInvoices extends PaginatedResponse<InvoiceHistoryItem> {}
export interface PaginatedTransactions extends PaginatedResponse<Transaction> {}