// app/(protected)/Sale/SOCL/types/types.ts

import { MinimalUser } from "@/app/(protected)/Settings/users/types/UserTypes";
import { Product } from "@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType";
import {
  MinimalBranch,
  MinimalInvoicePayment,
} from "../../invoice/types/invoiceType";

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
  current_selling_price?: number;
}

// ============= INVOICE RELATED TYPES =============

export interface SimpleInvoice {
  id: number;
  invoice_number: string;
  customer: MinimalCustomer;
}

export interface Invoice {
  delivery_status: string;
  delivery_charge: string;
  delivery_charge_paid: string;
  grand_total: string;
  id: number;
  invoice_number: string;
  invoice_date: string;
  status: "pending" | "processing" | "completed" | "cancelled";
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
  payment_details: MinimalInvoicePayment[];
  is_active?: boolean;
}

export interface InvoiceItem extends BaseModel {
  invoice: SimpleInvoice;
  product: Product; // Use full Product type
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

// Minimal invoice type for search results (doesn't include items)
export interface InvoiceForReturn {
  id: number;
  invoice_number: string;
  invoice_date: string;
  status: string;
  customer: MinimalCustomer;
  total_amount: string;
}

// ============= RETURN AND REFUND RELATED TYPES =============

export type ReturnStatus =
  | "pending_approval"
  | "approved"
  | "rejected"
  | "processed";
export type RefundMethod = "original" | "cash" | "adjust_due";

export interface Return extends BaseModel {
  invoice_item: InvoiceItem;
  invoice_item_id: number;
  quantity: number;
  return_reason: string;
  return_date: string;
  status: ReturnStatus;
  total_returned_value: string;
  customer_name: string;
  product_name: string;
  invoice_number: string;
  refund_method: RefundMethod;
  notes: string | null;
  can_process_refund: boolean;
  original_payment_type: string;
  approved_by_email: string | null;
  approved_at: string | null;
  rejection_reason: string | null;

  // Additional fields from your backend
  branch?: MinimalBranch;
  created_by?: MinimalUser;
}

export interface ReturnListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Return[];
}

export interface CreateReturnPayload {
  invoice_item_id: number;
  quantity: number;
  return_reason: string;
  refund_method: RefundMethod;
  notes?: string;
}

export interface ProcessRefundPayload {
  refund_method: RefundMethod;
  payment_type?: number;
  notes?: string;
  bank_account_id?: number | null;
  mfs_account_id?: number | null;
  cash_account_id?: number | null;
}

export interface ProcessRefundResponse {
  success: boolean;
  message: string;
  refund_method: string;
  transaction_id: number | null;
  status: ReturnStatus;
}

export interface RefundReceipt {
  id?: number;
  receipt_number: string;
  amount: string;
  payment_type_name: string;
  refund_method: string;
  issued_by: string;
  issued_at: string;
  processed_at?: string;
  customer_name: string;
  branch_name: string;
  notes: string | null;
  return_reason: string;
  product_name: string;
  invoice_number: string;
  invoice_id?: number;
}

// ============= APPROVAL MANAGEMENT TYPES =============

export interface ManageApprovalPayload {
  action: "approve" | "reject";
  notes?: string;
  rejection_reason?: string;
}

export interface ManageApprovalResponse {
  status: string;
  message: string;
  data: Return;
}

// ============= PAYMENT RELATED TYPES =============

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
  branch_details: {
    id: number;
    name: string;
  };
  branch_name: string;
}

// ============= MINIMAL TYPES =============

export interface MinimalReturn {
  id: number;
  quantity: number;
  product_name: string;
  status: ReturnStatus;
  total_returned_value: string;
  return_date: string;
  refund_method?: RefundMethod;
}
