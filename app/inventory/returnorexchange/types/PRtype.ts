// app/inventory/returnorexchange/types/PRtype.ts

export type PurchaseReturnStatus = "pending_claim" | "approved" | "rejected";

export interface PurchaseReturnDetail {
  id: number;
  product: number;
  product_name: string;
  quantity: number;
  reason: string;
  reason_display: string;
  total_value: string;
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

export interface PurchaseExchange {
  id: number;
  returned_item_return: number;
  new_purchased_item: number;
  exchanged: boolean;
  created_by_email: string | null;
  created_at: string;
  updated_at: string;
}