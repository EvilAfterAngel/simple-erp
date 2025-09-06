// PCtype.ts

import { Organization } from "@/app/Settings/organization/types/organization";
import { Warehouse } from "../../warehouse/types/WarehouseTypes";
import { User } from "@/types/user";
import { GoodsReceiptItem } from "../../grn/types/GRNTypes";
import { Supplier } from "../../supplier/types/SupplierTypes";


export type PurchaseChallanStatus = 'in_progress' | 'delivered' | 'returned' | 'exchanged';

export interface PurchaseChallanItem {
    id: number;
    product_name: string;
    quantity: number;
}

export interface PurchaseChallan {
    id: number;
    order_number: string;
    warehouse_name: string;
    status: PurchaseChallanStatus;
    delivery_date: string | null;
    created_by_email: string;
    items: PurchaseChallanItem[];
    created_at: string;
    updated_at: string;
    supplier_id: number;
    supplier_name: string;
    supplier_address: string;
    supplier_telephone_number: string;
}

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface PurchaseChallanItem {
    id: number;
    order: number; // PurchaseOrder ID
    product: number; // Product ID
    product_name: string;
    product_sku: string;
    order_number: string;
    quantity: number;
    unit_cost: number;
    total_price: number;
    due_amount: number;
    discount: number;
    tax: number;
    vat: number;
    subtotal: number;
    payment_type: string;
    payment_status: string;
    created_by?: number; // CustomUser ID
    is_returned: boolean;
    return_date: string | null;
}

export interface PurchaseChallanItemCreateRequest {
    order: number;
    product: number;
    quantity: number;
    discount?: number;
    tax?: number;
    vat?: number;
}

export interface PurchaseChallanItemUpdateRequest {
    quantity?: number;
    discount?: number;
    tax?: number;
    vat?: number;
    is_returned?: boolean;
    return_date?: string | null;
}

export interface PaginatedPurchaseChallanItems {
    count: number;
    next: string | null;
    previous: string | null;
    results: PurchaseChallanItem[];
}

export interface PurchaseChallanPrintData {
  organization: Organization;
  warehouse: Warehouse;
  status: string;
  delivery_date: string;
  goodsReceiptNote: {
    notes: string | null;
    reviewed_by: User | null;
    items: GoodsReceiptItem[];
    purchase_order: {
      id: number;
      order_number: string;
      status: string;
      supplier: Supplier;
    };
  };
}