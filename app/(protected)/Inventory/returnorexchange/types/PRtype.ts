// app/Inventory/returnorexchange/types/PRtype.ts
import { z } from "zod";

export enum PurchaseReturnStatus {
  PENDING_CLAIM = "pending_claim",
  APPROVED = "approved",
  REJECTED = "rejected",
  PROCESSED = "processed",
}

export interface PurchaseReturn {
  id: number;
  purchase_order: number;
  order_number: string;
  supplier_name: string;
  notes: string;
  return_date: string;
  status: PurchaseReturnStatus;
  created_by_email: string;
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
}

export interface PurchaseExchange {
  id: number;
  returned_item_return: number;
  new_purchased_item: number;
  price_difference: number;
  exchanged: boolean;
  created_by_email: string | null;
  created_at: string;
  updated_at: string;
}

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
  details: z.array(purchaseReturnDetailSchema).min(1, "You must add at least one item to the return claim."),
  temp_product: z.string().optional(),
  temp_quantity: z.string().refine(val => !val || !isNaN(parseInt(val, 10)), {
    message: "Quantity must be a valid number"
  }),
  temp_reason: z.string().optional(),
});

export type PurchaseReturnFormValues = z.infer<typeof purchaseReturnFormSchema>;