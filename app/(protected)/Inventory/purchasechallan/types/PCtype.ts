// app\(protected)\Inventory\purchasechallan\types\PCtype.ts

import { Organization } from "@/app/(protected)/Settings/organization/types/organization";
import { Warehouse } from "@/app/(protected)/Settings/warehouse/types/WarehouseTypes";
import { User } from "@/types/user";
import { GoodsReceiptItem } from "../../grn/types/GRNTypes";
import { Supplier } from "../../supplier/types/SupplierTypes";

export type PurchaseChallanStatus = 'in_progress' | 'delivered' | 'returned' | 'exchanged';

export interface PurchaseChallanItem {
    id: number;
    product: number;
    product_name: string;
    product_sku: string;
    quantity: number;
    created_by?: number;
    created_by_email?: string;
    updated_by?: number;
    updated_by_email?: string;
    created_at: string;
    created_at_local?: string;
    updated_at: string;
    updated_at_local?: string;
}

export interface PurchaseChallan {
    id: number;
    order_number: string;
    warehouse: number;
    warehouse_name: string;
    status: PurchaseChallanStatus;
    delivery_date: string | null;
    is_active: boolean;
    created_by?: number;
    created_by_email?: string;
    updated_by?: number;
    updated_by_email?: string;
    created_at: string;
    created_at_local?: string;
    updated_at: string;
    updated_at_local?: string;
    deleted_at: string | null;
    items: PurchaseChallanItem[];
}

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

// Purchase Challan Item endpoints
export interface PurchaseChallanItemCreateRequest {
    challan: number;  // Note: changed from 'order' to 'challan' based on model
    product: number;
    quantity: number;
}

export interface PurchaseChallanItemUpdateRequest {
    quantity?: number;
    // Note: is_returned and return_date removed as they're not in the new model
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

// For soft delete operations
export interface PurchaseChallanSoftDeleteRequest {
    is_active: boolean;
}