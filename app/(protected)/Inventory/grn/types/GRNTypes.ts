// app\(protected)\Inventory\grn\types\GRNTypes.ts

import { User } from "@/types/user";
import { Supplier } from "@/app/(protected)/Inventory/supplier/types/SupplierTypes";
import { Warehouse } from "@/app/(protected)/Settings/warehouse/types/WarehouseTypes";

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export type GRNStatus = "pending" | "reviewed" | "approved";

export interface MinimalPurchaseOrder {
  id: number;
  order_number: string;
  supplier: Supplier;
  status: "draft" | "ordered" | "completed" | "cancelled";
  estimated_delivery_date?: string | null;
  warehouse?: Warehouse;
}

export interface GoodsReceiptNote {
  id: number;
  purchase_order: MinimalPurchaseOrder;
  status: GRNStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  
  // Trackers for business workflow
  received_by: User | null;
  reviewed_by: User | null;
  reviewed_at: string | null;
  approved_at: string | null;
  
  // New fields for display (from serializers)
  purchase_order_number?: string;
  supplier_name?: string;
  warehouse_name?: string;
  
  // Items
  items: GoodsReceiptItem[];
}

export interface GoodsReceiptItem {
  id: number;
  product_name: string;
  product_sku: string;
  ordered_quantity: number;
  quantity_received: number;
  quantity_damaged: number;
  created_at?: string;
  updated_at?: string;
  created_by?: User | null;
}

export interface UpdateGrnPayload {
  notes?: string | null;
  items?: {
    id: number;
    quantity_received: number;
    quantity_damaged: number;
  }[];
}

export interface ApproveGRNResponse {
  status: string;
  return_claim_created?: boolean;
  discrepancies_found?: boolean;
  discrepancy_details?: string[];
  message?: string;
}

export interface ReviewGRNResponse {
  status: string;
  grn_status?: GRNStatus;
  reviewed_by?: string;
  reviewed_at?: string;
}