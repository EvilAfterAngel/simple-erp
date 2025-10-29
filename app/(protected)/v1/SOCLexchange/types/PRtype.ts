// app/pos/returnorexchange/types/PRtype.ts

import { z } from "zod";

export type SaleReturnStatus = "pending_approval" | "approved" | "rejected" | "processed";
export type ExchangeStatus = "pending_approval" | "approved" | "rejected" | "processed";
export type PaymentStatus = "pending" | "partial" | "paid" | "overpaid";
export type RefundMethod = "original" | "cash" | "credit" | "adjust_due";

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface SaleReturn {
  id: number;
  invoice_item: {
    id: number;
    product: {
      id: number;
      product_name: string;
      product_sku?: string;
    };
    invoice: {
      id: number;
      invoice_number: string;
      customer: {
        id: number;
        customer_name: string;
        total_due: string;
      };
      branch: {
        id: number;
        name: string;
      };
    };
    quantity: number;
    unit_cost: string;
    total_price: string;
    payment_type: string;
    payment_status: string;
  };
  return_reason: string;
  return_date: string;
  refund_method: RefundMethod;
  notes?: string;
  created_by_email: string;
  total_returned_value: string;
  can_process_refund: boolean;
  original_payment_type: string;
  customer_name: string;
  product_name: string;
  invoice_number: string;
  status: SaleReturnStatus;
  approved_by_email?: string;
  approved_at?: string;
  rejection_reason?: string;
  can_approve?: boolean;
  can_reject?: boolean;
  can_process?: boolean;
}

export interface SaleExchange {
  id: number;
  returned_item_return: {
    id: number;
    invoice_item: {
      product: {
        product_name: string;
      };
      invoice: {
        invoice_number: string;
      };
    };
  };
  new_purchased_item: {
    id: number;
    product: {
      product_name: string;
    };
    invoice: {
      invoice_number: string;
    };
  };
  exchanged: boolean;
  exchange_date: string;
  notes?: string;
  created_by_email: string | null;
  price_difference: string;
  requires_additional_payment: boolean;
  requires_refund: boolean;
  customer_name: string;
  returned_product: string;
  new_product: string;
  status: ExchangeStatus;
  status_display: string;
  approved_by_email?: string;
  approved_at?: string;
  rejection_reason?: string;
  can_process_exchange: boolean;
  payment_status: PaymentStatus;
  payment_status_display: string;
  amount_paid: string;
  remaining_payment: string;
}

export interface RefundReceipt {
  id: number;
  receipt_number: string;
  invoice_number: string;
  customer: string;
  branch: string;
  amount: string;
  payment_type_name: string;
  refund_method: RefundMethod;
  issued_by: string;
  issued_at: string;
  notes?: string;
}

export interface PaymentType {
  id: number;
  name: string;
}

export interface BankAccount {
  id: number;
  account_name: string;
  account_number: string;
  bank_name: string;
}

export interface MFSAccount {
  id: number;
  account_name: string;
  phone_number: string;
  provider: string;
}

export interface CashAccount {
  id: number;
  name: string;
  branch: {
    id: number;
    name: string;
  };
}

// Schemas
export const approveExchangeSchema = z.object({
  action: z.enum(['approve', 'reject']),
  notes: z.string().optional(),
  rejection_reason: z.string().optional(),
});

export const processExchangeSchema = z.object({
  notes: z.string().optional(),
});

export const approveReturnSchema = z.object({
  notes: z.string().optional(),
});

export const rejectReturnSchema = z.object({
  rejection_reason: z.string().min(1, "Rejection reason is required"),
});

export const saleReturnUpdateSchema = z.object({
  return_reason: z.string().min(3, "A reason is required.").optional(),
  refund_method: z.enum(["original", "cash", "credit", "adjust_due"]).optional(),
  notes: z.string().optional(),
});

// Payload Types
export type ApproveExchangePayload = z.infer<typeof approveExchangeSchema>;
export type ProcessExchangePayload = z.infer<typeof processExchangeSchema>;
export type ApproveReturnPayload = z.infer<typeof approveReturnSchema>;
export type RejectReturnPayload = z.infer<typeof rejectReturnSchema>;
export type SaleReturnUpdatePayload = z.infer<typeof saleReturnUpdateSchema>;

// Response Types
export interface ProcessExchangeResponse {
  success: boolean;
  message: string;
  status: ExchangeStatus;
  price_difference: string;
  requires_additional_payment: boolean;
  requires_refund: boolean;
  payment_status: PaymentStatus;
  remaining_payment: string;
}

export interface ApproveExchangeResponse {
  success: boolean;
  message: string;
  status: ExchangeStatus;
}

export interface ProcessRefundResponse {
  success: boolean;
  message: string;
  refund_method: RefundMethod;
  transaction_id?: number;
  status: SaleReturnStatus;
}

export interface ProcessExchangePaymentResponse {
  success: boolean;
  message: string;
  transaction_id: number;
  amount_paid: string;
  remaining_payment: string;
  payment_status: PaymentStatus;
}

export interface RefundReceiptResponse {
  receipt_number: string;
  amount: string;
  payment_type: string;
  refund_method: RefundMethod;
  issued_by: string;
  issued_at: string;
  customer_name: string;
  branch_name: string;
  notes?: string;
  return_reason: string;
  product_name: string;
  invoice_number: string;
}

export interface ApproveReturnResponse {
  status: string;
}

export interface RejectReturnResponse {
  status: string;
}

// Filter Types
export interface ReturnFilters {
  status?: SaleReturnStatus;
  refund_method?: RefundMethod;
  invoice?: number;
}

export interface ExchangeFilters {
  exchanged?: boolean;
  status?: ExchangeStatus;
  payment_status?: PaymentStatus;
}