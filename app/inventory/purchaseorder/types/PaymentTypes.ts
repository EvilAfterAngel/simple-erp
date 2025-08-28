
// Purchsae payment types

export interface MinimalUser {
  id: number;
  emp_id: string;
  email: string;
  full_name: string;
}

export interface SimpleSupplier {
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

export interface SimpleProduct {
    id: number;
    product_name: string;
    product_sku: string;
}


export interface PurchaseOrderDetail {
  id: number;
  product: number | SimpleProduct; // Can be just an ID or a nested object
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
}


// ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
// Main Data Structure Types
// ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

/**
 * Represents a complete Purchase Order object.
 */
export interface PurchaseOrder {
  id: number;
  order_number: string;
  supplier: SimpleSupplier;
  warehouse: SimpleWarehouse;
  order_date: string;
  created_at: string;
  updated_at: string;
  created_by: MinimalUser;
  status: 'draft' | 'ordered' | 'completed' | 'cancelled';
  estimated_delivery_date: string | null;
  details: PurchaseOrderDetail[];
  paid_amount: string; // Serializer-added field
  branch_id: number | null; // Serializer-added field
}

/**
 * Represents a single purchase payment record fetched from the server.
 */
export interface PurchasePayment {
  id: number;
  purchase_order: number;
  amount: string;
  payment_type: number;
  payment_type_name: string;
  payment_date: string;
  bank_account: number | null;
  mfs_account: number | null;
  central_cash_account: number | null;
  created_by: number;
  created_by_email: string;
}


// ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
// API Payload & Response Types
// ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

/**
 * The data payload sent to the API to create a new purchase payment.
 */
export interface CreatePurchasePaymentPayload {
  purchase_order: number;
  amount: number;
  payment_type: number;
  bank_account: number | null;
  mfs_account: number | null;
  central_cash_account: number | null;
}

/**
 * The data payload sent to the API to create a new purchase order.
 */
export interface CreatePurchaseOrderPayload {
    supplier_id: number;
    warehouse_id: number;
    status: 'draft' | 'ordered';
    estimated_delivery_date?: string | null;
    details: {
        product: number;
        quantity: number;
        discount?: number;
        tax?: number;
        vat?: number;
    }[];
}

/**
 * The data payload sent to the API to update a purchase order.
 */
export interface UpdatePurchaseOrderPayload {
    status?: 'draft' | 'ordered' | 'completed' | 'cancelled';
    estimated_delivery_date?: string | null;
    details?: {
        id?: number;
        product: number;
        quantity: number;
        discount?: number;
        tax?: number;
        vat?: number;
    }[];
}


/**
 * A generic interface for paginated API responses.
 */
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/**
 * The specific paginated response type for a list of Purchase Orders.
 */
export type PaginatedPurchaseOrderResponse = PaginatedResponse<PurchaseOrder>;

/**
 * The specific paginated response type for a list of Purchase Payments.
 */
export type PaginatedPurchasePaymentResponse = PaginatedResponse<PurchasePayment>;