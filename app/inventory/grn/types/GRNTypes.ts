// app/inventory/grn/types/GRNTypes.ts

import { User } from "@/types/user";
// Remove the PurchaseOrder import as we'll define a minimal version
import { Supplier } from "../../supplier/types/SupplierTypes";
import { Warehouse } from "../../warehouse/types/WarehouseTypes";

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

// THIS IS THE CORRECT REPRESENTATION OF THE NESTED OBJECT
export interface MinimalPurchaseOrder {
  id: number;
  order_number: string;
  status: "draft" | "ordered" | "completed" | "cancelled";
}

export interface GoodsReceiptNote {
  id: number;
  purchase_order: MinimalPurchaseOrder; // Use the minimal type
  supplier: Supplier;
  warehouse: Warehouse;
  status: "pending" | "reviewed" | "approved";
  notes: string | null;
  received_at: string;
  reviewed_by: User | null;
  reviewed_at: string | null;
  approved_at: string | null;
  received_by: User | null;
  items: GoodsReceiptItem[];
  estimated_delivery_date: string | null; // Add this field from the serializer fix
}


export interface GoodsReceiptItem {
  id: number;
  product_name: string;
  product_sku: string;
  ordered_quantity: number;
  quantity_received: number;
  quantity_damaged: number;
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
  stock_updated: boolean;
  purchase_challan_created: boolean;
  return_claim_created: boolean;
  discrepancies_found: boolean;
  discrepancy_details: string[];
}
export interface ReviewGRNResponse {
  status: string;
  grn_status: GoodsReceiptNote['status'];
  reviewed_by: string;
  reviewed_at: string;
}