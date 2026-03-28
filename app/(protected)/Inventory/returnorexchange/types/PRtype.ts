// app/(protected)/Inventory/returnorexchange/types/PRtype.ts

import { z } from "zod";
import {
  BankAccount,
  MFSAccount,
  CashAccount,
  CentralCash,
  PaymentTypeModel, // Changed from PaymentType to PaymentTypeModel
  // Remove ValidPaymentType if not needed
} from "@/app/(protected)/Accounts/types/account-types"; // Fixed the path (lowercase)

export enum PurchaseReturnStatus {
  PENDING_CLAIM = "pending_claim",
  APPROVED = "approved",
  REJECTED = "rejected",
  PROCESSED = "processed",
}

export const PurchaseReturnStatusDisplay: Record<PurchaseReturnStatus, string> =
  {
    [PurchaseReturnStatus.PENDING_CLAIM]: "Pending Claim",
    [PurchaseReturnStatus.APPROVED]: "Approved by Supplier",
    [PurchaseReturnStatus.REJECTED]: "Rejected by Supplier",
    [PurchaseReturnStatus.PROCESSED]: "Refund Processed",
  };

export interface PurchaseReturn {
  id: number;
  purchase_order: number;
  order_number: string;
  supplier_name: string;
  notes: string;
  status: PurchaseReturnStatus;
  is_active: boolean;
  created_at: string;
  created_at_local?: string;
  updated_at: string;
  updated_at_local?: string;
  deleted_at: string | null;
  created_by: number;
  created_by_email: string;
  updated_by?: number;
  updated_by_email?: string;
  details: PurchaseReturnDetail[];
}

export interface PurchaseReturnDetail {
  id: number;
  product: number;
  product_name: string;
  quantity: number;
  reason: string;
  reason_display: string;
  total_value: string;
  created_at: string;
  created_at_local?: string;
  created_by?: number;
  created_by_email?: string;
}

export const ReturnReasonDisplay: Record<string, string> = {
  damaged: "Damaged on Arrival",
  short_shipped: "Short Shipped / Not Delivered",
  wrong_item: "Wrong Item Received",
  other: "Other",
};

export interface PurchaseExchange {
  id: number;
  branch?: number;
  branch_name?: string;
  supplier_name?: string;
  returned_item_return: number;
  new_purchased_item: number;
  exchanged: boolean;
  // --- AUDIT FIELDS ---
  is_active: boolean;
  created_by?: number;
  created_by_email: string | null;
  updated_by?: number;
  updated_by_email?: string | null;
  created_at: string;
  created_at_local?: string;
  updated_at: string;
  updated_at_local?: string;
  deleted_at: string | null;
}

// Purchase Return Form Schemas
export const purchaseReturnDetailSchema = z.object({
  product: z.number(),
  product_name: z.string(),
  quantity: z.number().min(1, "Quantity must be at least 1."),
  reason: z.string().min(1, "A reason must be selected."),
  max_quantity: z.number(),
});

export const purchaseReturnFormSchema = z.object({
  purchase_order: z.string().min(1, "A Purchase Order must be selected."),
  notes: z.string().optional(),
  details: z
    .array(purchaseReturnDetailSchema)
    .min(1, "You must add at least one item to the return claim."),
  temp_product: z.string().optional(),
  temp_quantity: z.string().refine((val) => !val || !isNaN(parseInt(val, 10)), {
    message: "Quantity must be a valid number",
  }),
  temp_reason: z.string().optional(),
});

export type PurchaseReturnFormValues = z.infer<typeof purchaseReturnFormSchema>;

// Re-export PaymentTypeModel from account-types
export type { PaymentTypeModel as PaymentType };

// Payment Type Options (can be derived from your existing payment types)
export interface PaymentTypeOption {
  id: number;
  name: string; // Changed from ValidPaymentType to string
  type: "cash" | "bank" | "mfs";
}

// Account Types for refunds
export type RefundAccountType = "bank" | "mfs" | "cash" | "central_cash";

// Union type for all possible refund destination accounts
export type RefundDestinationAccount =
  | { type: "bank"; account: BankAccount }
  | { type: "mfs"; account: MFSAccount }
  | { type: "cash"; account: CashAccount }
  | { type: "central_cash"; account: CentralCash };

// Refund Form Schemas
export const refundFormSchema = z.object({
  amount: z.number().positive("Amount must be positive"),
  payment_type: z.number().int().positive("Payment type is required"),
  notes: z.string().optional(),
  account_type: z.enum(["bank", "mfs", "cash", "central_cash"]),
  account_id: z.number().int().positive("Account is required"),
});

export type RefundFormValues = z.infer<typeof refundFormSchema>;

// API Payload Interface (matches backend expectations)
export interface RefundApiPayload {
  amount: number;
  payment_type: number;
  notes?: string;
  bank_account_id?: number | null;
  mfs_account_id?: number | null;
  cash_account_id?: number | null;
  central_cash_account_id?: number | null;
}

// Helper function to transform form values to API payload
export function transformRefundFormToApiPayload(
  formValues: RefundFormValues,
): RefundApiPayload {
  const payload: RefundApiPayload = {
    amount: formValues.amount,
    payment_type: formValues.payment_type,
    notes: formValues.notes,
    bank_account_id: null,
    mfs_account_id: null,
    cash_account_id: null,
    central_cash_account_id: null,
  };

  // Map account_id to the correct field based on account_type
  switch (formValues.account_type) {
    case "bank":
      payload.bank_account_id = formValues.account_id;
      break;
    case "mfs":
      payload.mfs_account_id = formValues.account_id;
      break;
    case "cash":
      payload.cash_account_id = formValues.account_id;
      break;
    case "central_cash":
      payload.central_cash_account_id = formValues.account_id;
      break;
  }

  return payload;
}

// Account type display names
export const AccountTypeDisplay: Record<RefundAccountType, string> = {
  bank: "Bank Account",
  mfs: "Mobile Financial Service",
  cash: "Branch Cash Account",
  central_cash: "Central Cash Account",
};

// Status color mapping for UI
export const PurchaseReturnStatusColor: Record<PurchaseReturnStatus, string> = {
  [PurchaseReturnStatus.PENDING_CLAIM]: "yellow",
  [PurchaseReturnStatus.APPROVED]: "green",
  [PurchaseReturnStatus.REJECTED]: "red",
  [PurchaseReturnStatus.PROCESSED]: "blue",
};

// Reason color mapping for UI
export const ReturnReasonColor: Record<string, string> = {
  damaged: "red",
  short_shipped: "orange",
  wrong_item: "yellow",
  other: "gray",
};
