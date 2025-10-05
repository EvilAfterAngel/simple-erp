// app/inventory/purchaseorder/types/POtype.ts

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
  supplier_balance?: string | number;
}

export interface SimpleWarehouse {
  id: number;
  warehouse_name: string;
  warehouse_address: string;
  warehouse_telephone_number: string;
}

export type PurchaseOrderStatus = 'draft' | 'ordered' | 'completed' | 'cancelled';

export interface PurchaseOrderDetail {
  id: number;
  order: number;
  order_number: string;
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

export interface PurchasePayment {
  id: number;
  created_by: number;
  created_by_email: string;
  purchase_order: number;
  amount: string;
  payment_type: number;
  payment_type_name: string;
  payment_date: string;
  bank_account: number | null;
  mfs_account: number | null;
  central_cash_account: number | null;
}

// ============================================================================
// API PAYLOADS & RESPONSES
// ============================================================================

export interface PurchaseOrderDetailPayload {
  id?: number;
  product: number;
  quantity: number;
  discount?: string | number;
  tax?: string | number;
  vat?: string | number;
}

export interface CreatePurchaseOrderPayload {
  supplier_id: number;
  warehouse_id: number;
  status: 'draft' | 'ordered';
  estimated_delivery_date?: string | null;
  details: PurchaseOrderDetailPayload[];
}

export interface UpdatePurchaseOrderPayload {
  status?: PurchaseOrderStatus;
  estimated_delivery_date?: string | null;
  details?: PurchaseOrderDetailPayload[];
}

export interface CreatePurchasePaymentPayload {
  purchase_order: number;
  amount: number;
  payment_type: number;
  bank_account?: number | null;
  mfs_account?: number | null;
  central_cash_account?: number | null;
}

/**
 * NEW: Payload for processing a direct refund on a purchase return.
 * This matches the DirectRefundSerializer on the backend.
 */
export interface DirectRefundPayload {
  amount: number;
  payment_type: number;
  notes?: string;
  bank_account_id?: number | null;
  mfs_account_id?: number | null;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type PaginatedPurchaseOrders = PaginatedResponse<PurchaseOrder>;
export type PaginatedPurchaseOrderDetails = PaginatedResponse<PurchaseOrderDetail>;
export type PaginatedPurchasePayments = PaginatedResponse<PurchasePayment>;

export interface PurchaseOrderDetailForSelect {
  id: number;
  product_name: string;
  order_number: string;
}