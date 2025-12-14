// app/(protected)/Inventory/purchaseorder/types/purchaseOrderType.ts

import { Product } from "@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType"; // Assuming this path is correct

// Re-usable minimal types (or define here if not globally available)
export interface MinimalUser {
    id: number;
    emp_id: string;
    email: string;
    full_name: string;
}

export interface MinimalSupplier {
    id: number;
    supplier_name: string;
    supplier_address: string;
    supplier_telephone_number: string;
    supplier_balance: string;
    total_purchased: string;
    total_paid: string;
    total_due: string;
}

export interface MinimalWarehouse {
    id: number;
    warehouse_name: string;
    warehouse_address: string;
    warehouse_telephone_number: string;
}

// Purchase Order Detail (Line Item)
export interface PurchaseOrderDetail {
    id: number;
    product: Product; // Full Product interface from product-catalogs
    quantity: number;
    unit_cost: string; // Decimal field from Django
    total_price: string; // Decimal field from Django
    due_amount: string;
    discount: string;
    tax: string;
    vat: string;
    subtotal: string;
    payment_type: string;
    payment_status: string;
    is_returned: boolean;
    return_date: string | null;
    created_by: MinimalUser;
}

// Purchase Order (Main PO Header)
export interface PurchaseOrder {
    id: number;
    order_number: string;
    supplier: MinimalSupplier;
    warehouse: MinimalWarehouse;
    order_date: string; // Date string (YYYY-MM-DD)
    created_at: string; // DateTime string
    updated_at: string; // DateTime string
    status: 'draft' | 'ordered' | 'completed' | 'cancelled';
    estimated_delivery_date: string | null; // Date string (YYYY-MM-DD)
    created_by: MinimalUser;
    
    // Properties from backend model
    total_value: string; // Calculated property on backend
    
    details: PurchaseOrderDetail[]; // Nested items for hydrated view
}

// Hydrated Purchase Order for Print (similar to HydratedInvoice)
export interface HydratedPurchaseOrder extends PurchaseOrder {
    details: PurchaseOrderDetail[];
}

// Generic Paginated Response (can be re-used)
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

// Specific Paginated PO Response
export interface PurchaseOrderListResponse extends PaginatedResponse<PurchaseOrder> {}

// Actions/Payloads
export interface CreatePurchaseOrderPayload {
    supplier: number;
    warehouse: number;
    order_date?: string; // Optional, backend defaults
    estimated_delivery_date?: string | null;
    status?: 'draft' | 'ordered'; // Only allow initial draft or ordered
    items: {
        product: number;
        quantity: number;
        discount?: string;
        tax?: string;
        vat?: string;
    }[];
}

export interface UpdatePurchaseOrderPayload {
    supplier?: number;
    warehouse?: number;
    order_date?: string;
    estimated_delivery_date?: string | null;
    status?: 'draft' | 'ordered' | 'completed' | 'cancelled';
    items?: {
        id?: number; // Optional for existing items
        product: number;
        quantity: number;
        discount?: string;
        tax?: string;
        vat?: string;
    }[];
}
