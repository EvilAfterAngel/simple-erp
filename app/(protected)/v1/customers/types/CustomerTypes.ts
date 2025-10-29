// app\v1\customers\types\CustomerTypes.ts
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

// ... rest of your interfaces
export interface Transaction {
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

export interface InvoiceHistoryItem {
  id: number;
  invoice_number: string;
  invoice_date: string;
  status: string;
  total_amount: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}