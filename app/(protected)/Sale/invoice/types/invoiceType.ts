// app/(protected)/Sale/invoice/types/invoiceType.ts

import { Product } from "@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType";
import { MinimalUser } from "@/app/(protected)/Settings/users/types/UserTypes";

// ============= ENUMS (Match Backend Choices Exactly) =============

export type InvoiceStatus =
  | "pending"
  | "processing"
  | "completed"
  | "cancelled";

export type DeliveryStatus =
  | "NONE"
  | "PAID_BY_CUSTOMER"
  | "PAID_BY_BRANCH"
  | "FREE";

export type ReturnStatus =
  | "pending_approval"
  | "approved"
  | "rejected"
  | "processed";

export type RefundMethod = "original" | "cash" | "adjust_due";

export type ChallanItemStatus =
  | "BOOKED"
  | "PREPARED"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "PENDING_TRANSFER"
  | "BACKORDERED";

export type ReturnReason = string;

export type TransactionType = "sale" | "refund" | "delivery_income";

// ============= CORE MODELS =============

export interface MinimalCustomer {
  id: number;
  customer_name: string;
  phone_number1: string;
  phone_number2: string;
  address: string;
  total_due: string;
}

export interface MinimalBranch {
  id: number;
  name: string;
  phone_number: string;
  address: string;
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

// ============= CHALLAN MODELS =============

export interface ChallanItem {
  id: number;
  challan: number;
  invoice_item: number;
  quantity: number;
  status: ChallanItemStatus;
  notes?: string;
  created_by?: MinimalUser;
  created_at: string;
  product_name?: string;
  product_sku?: string;
}

export interface Challan {
  id: number;
  invoice: number;
  branch: MinimalBranch;
  status:
    | "in_progress"
    | "delivered"
    | "booking"
    | "returned"
    | "exchanged"
    | "cancelled";
  delivery_date?: string;
  created_by: MinimalUser;
  created_at: string;
  updated_at: string;
  items: ChallanItem[];
}

// ============= RETURN MODELS =============

export interface Return {
  id: number;
  invoice_item: number;
  quantity: number;
  return_reason: string;
  return_date: string;
  status: ReturnStatus;
  approved_by?: MinimalUser;
  approved_at?: string;
  rejection_reason?: string;
  refund_method: RefundMethod;
  notes?: string;
  created_by: MinimalUser;

  // Read-only properties
  total_returned_value: string;
  customer_name: string;
  product_name: string;
  invoice_number: string;
  can_process_refund: boolean;
}

export interface RefundReceipt {
  id: number;
  receipt_number: string;
  customer_return: number;
  transaction: number;
  customer: MinimalCustomer;
  branch: MinimalBranch;
  amount: string;
  payment_type_name: string;
  refund_method: RefundMethod;
  issued_by: MinimalUser;
  issued_at: string;
  notes?: string;
}

// ============= EXCHANGE MODELS - UPDATED =============

/**
 * Represents the structure of a returned item in an exchange
 */
export interface ExchangeReturnedItem {
  id: number;
  product: Product;
  quantity: number;
  unit_price: string;
  total_price: string;
}

/**
 * Represents the structure of a new item in an exchange
 */
export interface ExchangeNewItem {
  id: number;
  product: Product;
  quantity: number;
  unit_price: string;
  total_price: string;
}

// ============= EXCHANGE MODELS - CORRECTED =============

export interface Exchange {
  id: number;
  invoice: number;
  invoice_details?: SimpleInvoice;

  // The returned item details (from original invoice)
  returned_item: {
    id: number;
    product: Product;
    invoice_item: number;
  };
  returned_quantity: number;
  returned_item_unit_price: string;

  // The new item details (being exchanged for) - FIXED
  new_product: Product;  // Direct Product object, not nested
  new_quantity: number;
  new_item_unit_price: string;

  // Financial
  price_difference: string;

  // Workflow
  status: "pending_approval" | "approved" | "rejected" | "processed";
  approved_by?: MinimalUser;
  approved_at?: string;
  rejection_reason?: string;
  notes?: string;

  // Audit
  created_by: MinimalUser;
  created_at: string;
}

// ============= INVOICE ITEM MODELS =============

export interface SimpleInvoice {
  id: number;
  invoice_number: string;
  customer: MinimalCustomer;
}

export interface InvoiceItem {
  id: number;
  invoice: SimpleInvoice;
  product: Product;
  quantity: number;
  unit_cost: string;
  discount: string;
  tax: string;
  vat: string;
  total_price: string;
  notes?: string;
  payment_type: string;
  payment_status: string;
  created_by: MinimalUser;
  created_at: string;

  // Read-only properties
  returnable_quantity: number;

  // Related data (optional, for UI)
  challan_items?: ChallanItem[];
  customer_returns?: Return[];
  exchanges_as_returned_item?: Exchange[];
}

// ============= INVOICE PAYMENT MODELS =============

export interface InvoicePayment {
  id: number;
  invoice: number;
  payment_type: PaymentType;
  amount: string;
  payment_date: string;
  bank_account?: BankAccount;
  mfs_account?: MFSAccount;
  cash_account?: CashAccount;
  created_by: MinimalUser;
}

export interface PaymentReceipt {
  id: number;
  receipt_number: string;
  invoice_payment: number;
  transaction: number;
  customer: MinimalCustomer;
  branch: MinimalBranch;
  amount: string;
  payment_type_name: string;
  issued_by: MinimalUser;
  issued_at: string;
  notes?: string;
}

// Minimal version for embedding in Invoice
export interface MinimalInvoicePayment {
  id: number;
  amount: string;
  payment_type_name: string;
  payment_date: string;
}

// ============= INVOICE MODEL =============

export interface Invoice {
  id: number;
  invoice_number: string;
  customer: MinimalCustomer;
  branch: MinimalBranch;
  invoice_date: string;
  created_at: string;
  updated_at: string;
  status: InvoiceStatus;
  notes: string;

  // Delivery fields
  delivery_status: DeliveryStatus;
  delivery_charge: string;
  delivery_charge_paid: string;

  // Financial fields (all as strings for Decimal)
  grand_total: string;
  total_amount?: string;
  original_total_amount?: string;
  returned_amount?: string;
  adjusted_total_amount?: string;
  paid_amount: string;
  due_amount: string;

  // Related data
  items: InvoiceItem[];
  returns?: Return[];
  exchanges?: Exchange[];
  payment_details: MinimalInvoicePayment[];
  challan?: Challan;

  // Audit
  created_by: MinimalUser;
  is_active: boolean;
}

// ============= PAYLOAD TYPES =============

export interface CreateInvoiceItemSubPayload {
  product_id: number;
  quantity: number;
  discount?: string;
  tax?: string;
  vat?: string;
}

export interface CreateInvoiceWithItemsPayload {
  customer_id: number;
  branch_id: number;
  notes?: string;
  delivery_status?: DeliveryStatus;
  delivery_charge?: string;
  items: CreateInvoiceItemSubPayload[];
}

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

export interface CreateInvoicePaymentPayload {
  invoice: number;
  amount: string;
  payment_type: number;
  bank_account?: number | null;
  mfs_account?: number | null;
  cash_account?: number | null;
}

// ============= AMEND INVOICE PAYLOAD =============

export interface AmendInvoiceItemData {
  id?: number;
  product_id: number;
  quantity: number;
  discount?: string;
  tax?: string;
  vat?: string;
}

export interface AmendInvoicePayload {
  items: AmendInvoiceItemData[];
  items_to_delete_ids: number[];
}

// ============= RETURN/EXCHANGE PAYLOADS =============

export interface CreateReturnPayload {
  invoice_item: number;
  quantity: number;
  return_reason: string;
  refund_method?: RefundMethod;
  notes?: string;
}

export interface ProcessRefundPayload {
  payment_type: number;
  notes?: string;
  bank_account?: number | null;
  mfs_account?: number | null;
  cash_account?: number | null;
  forced_amount?: string;
}

export interface CreateExchangePayload {
  invoice: number;
  returned_item: number; // ID of the InvoiceItem being returned
  returned_quantity: number;
  new_product: number; // ID of the new Product
  new_quantity: number;
  notes?: string;
}

export interface CreateExchangePayload {
  invoice_id: number; // Note: 'invoice_id' not 'invoice'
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

// ============= RESPONSE TYPES =============

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface InvoiceListResponse extends PaginatedResponse<Invoice> {}

export interface InvoiceItemListResponse extends PaginatedResponse<InvoiceItem> {}

export interface ReturnListResponse extends PaginatedResponse<Return> {}

export interface ExchangeListResponse extends PaginatedResponse<Exchange> {}

// ============= DASHBOARD/SUMMARY TYPES =============

export interface InvoiceSummary {
  total_invoices: number;
  total_sales: string;
  total_paid: string;
  total_due: string;
  pending_invoices: number;
  processing_invoices: number;
  completed_invoices: number;
  cancelled_invoices: number;
}

export interface CustomerInvoiceSummary {
  customer: MinimalCustomer;
  total_purchased: string;
  total_paid: string;
  total_due: string;
  last_invoice_date?: string;
  invoices: SimpleInvoice[];
}

// ============= CUSTOMER FOLLOW-UP TYPES =============

export type FollowUpStatus = 'PENDING' | 'COMPLETED' | 'RESCHEDULED' | 'CANCELLED';
export type SatisfactionLevel = 'VERY_HAPPY' | 'HAPPY' | 'NEUTRAL' | 'UNHAPPY' | 'VERY_UNHAPPY' | 'N/A';
export type ReturnLikelihood = 'HIGH' | 'MEDIUM' | 'LOW' | 'UNLIKELY' | 'UNKNOWN';

export interface CustomerFollowUp {
  id: number;
  customer: number;
  customer_name: string;
  invoice: number | null;
  invoice_number: string | null;
  status: FollowUpStatus;
  followup_date: string | null;
  completed_date: string | null;
  notes: string | null;
  satisfaction_level: SatisfactionLevel;
  request_recontact: boolean;
  return_likelihood: ReturnLikelihood;
  created_by: number;
  created_by_email: string;
  created_at: string;
  updated_at: string;
}