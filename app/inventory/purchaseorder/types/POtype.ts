// app/inventory/purchaseorder/types/POtype.ts


export interface Supplier {
    id: number;
    created_by: number | null;
    created_by_email: string | null;
    supplier_name: string;
    supplier_address: string;
    supplier_telephone_number: string;
    supplier_balance?: number | string;
    total_purchased: number;
    total_paid: number;
    total_due: number;
    supplier_created_at: string;
    supplier_updated_at: string;
    is_active: boolean;
}

export interface MinimalUser {
  id: number;
  emp_id: string;
  email: string;
  full_name: string;
}


export type PurchaseOrderStatus = 'draft' | 'ordered' | 'completed' | 'cancelled';

export interface SimpleSupplier {
  supplier_balance: string | number | null | undefined;
  id: number;
  supplier_name: string;
  supplier_address: string;
  supplier_telephone_number: string;
}

export interface SimpleWarehouse {
  id: number;
  warehouse_name: string;
  warehouse_address: string;
  warehouse_telephone_number: string;
}


export interface PurchaseOrderDetail {
  order_number: string;
  id: number;
  order: number;
  product: number;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_cost: string; 
  total_price: string; 
  due_amount: string; 
  discount: string; 
  tax: string; 
  vat: string; 
  subtotal: string;
  payment_type: string;
  payment_status: string;
  created_by: number;
  is_returned: boolean;
  return_date: string | null;
}

export interface PurchaseOrder {
  created_by_email: string;
  id: number;
  order_number: string;
  supplier: SimpleSupplier;
  warehouse: SimpleWarehouse;
  order_date: string;
  created_at: string;
  updated_at: string;
  created_by: MinimalUser;
  status: PurchaseOrderStatus;
  estimated_delivery_date: string | null;
  details: PurchaseOrderDetail[];
  branch_id: number | null;
  paid_amount: string;
  supplier_balance: string;
  supplier_total_due: string;
}

/** Represents a full Purchase Payment object from the API. */
export interface PurchasePayment {
  id: number;
  created_by: number;
  purchase_order: number;
  amount: string; 
  payment_type: number;
  payment_type_name: string;
  payment_date: string; // Formatted as YYYY-MM-DD
  bank_account: number | null;
  mfs_account: number | null;
  central_cash_account: number | null;
}


// ============================================================================
// API PAYLOADS (for Create/Update operations)
// ============================================================================

/** Payload for a single line item when creating or updating a Purchase Order. */
export interface PurchaseOrderDetailPayload {
  id?: number;
  product: number;
  quantity: number;
  discount?: string | number;
  tax?: string | number;
  vat?: string | number;
}

/** Payload for creating a new Purchase Order. */
export interface CreatePurchaseOrderPayload {
  supplier_id: number;
  warehouse_id: number;
  estimated_delivery_date?: string | null;
  details: PurchaseOrderDetailPayload[];
}

/** Payload for updating an existing Purchase Order. */
export interface UpdatePurchaseOrderPayload {
  supplier_id?: number;
  warehouse_id?: number;
  status?: PurchaseOrderStatus;
  estimated_delivery_date?: string | null;
  details?: PurchaseOrderDetailPayload[];
}

/** Payload for creating a new Purchase Payment. */
export interface CreatePurchasePaymentPayload {
  purchase_order: number;
  amount: number;
  payment_type: number;
  bank_account?: number | null;
  mfs_account?: number | null;
  central_cash_account?: number | null;
}


// ============================================================================
// API RESPONSES
// ============================================================================

/** Generic interface for paginated API responses. */
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/** A paginated list of Purchase Orders. */
export type PaginatedPurchaseOrders = PaginatedResponse<PurchaseOrder>;

/** A paginated list of Purchase Order Details. */
export type PaginatedPurchaseOrderDetails = PaginatedResponse<PurchaseOrderDetail>;

/** A paginated list of Purchase Payments. */
export type PaginatedPurchasePayments = PaginatedResponse<PurchasePayment>;

export interface PurchaseOrderDetailForSelect {
  id: number;
  product_name: string;
  order_number: string; // The PO number this item belongs to
}