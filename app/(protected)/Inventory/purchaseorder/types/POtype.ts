// app/(protected)/Inventory/purchaseorder/types/POtype.ts
import { MinimalUser } from "@/app/(protected)/Settings/users/types/UserTypes";

export interface SimpleSupplier {
  id: number;
  supplier_name: string;
  supplier_address: string;
  supplier_telephone_number: string;
  supplier_balance?: string;
  total_purchased?: string;
  total_paid?: string;
  total_due?: string;
}

export interface SimpleWarehouse {
  id: number;
  warehouse_name: string;
  warehouse_address: string;
  warehouse_telephone_number: string;
}

export interface SimpleBranch {
  id: number;
  name: string;
}

export type PurchaseOrderStatus = 'draft' | 'ordered' | 'completed' | 'cancelled';

export interface PurchaseOrderDetail {
  id: number;
  order: number;
  product: {
    id: number;
    product_sku: string | null;
    product_name: string;
  };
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
  is_returned: boolean;
  return_date: string | null;
  created_by: MinimalUser;
  created_by_email?: string;
  updated_by?: MinimalUser | null;
  updated_by_email?: string;
  created_at?: string;
  created_at_local?: string;
  updated_at?: string;
  updated_at_local?: string;
  is_active?: boolean;
}

export interface PurchaseOrder {
  id: number;
  order_number: string;
  branch?: number;
  branch_name?: string;
  supplier: SimpleSupplier;
  warehouse: SimpleWarehouse;
  order_date: string;
  created_at: string;
  created_at_local?: string;
  updated_at: string;
  updated_at_local?: string;
  created_by: MinimalUser;
  created_by_email?: string;
  updated_by?: MinimalUser | null;
  updated_by_email?: string;
  status: PurchaseOrderStatus;
  estimated_delivery_date: string | null;
  is_active?: boolean;
  deleted_at?: string | null;
  
  // Nested data
  details?: PurchaseOrderDetail[];
  
  // Calculated fields
  paid_amount: string;
  supplier_balance: string;
  total_order_value: string;
  total_value?: string; // Alias for total_order_value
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

export interface PurchaseOrderDetailPayload {
  id?: number;
  product: number;
  quantity: number;
  discount?: number;
  tax?: number;
  vat?: number;
}

export interface CreatePurchaseOrderPayload {
  supplier_id: number;
  warehouse_id: number;
  status?: 'draft' | 'ordered';
  estimated_delivery_date?: string | null;
  details: PurchaseOrderDetailPayload[];
}

export interface UpdatePurchaseOrderPayload {
    status?: PurchaseOrderStatus;
    supplier_id?: number;
    warehouse_id?: number;
    estimated_delivery_date?: string | null;
    details?: Array<{
        id?: number;
        product: number;
        quantity: number;
        discount: number;
        tax: number;
        vat: number;
    }>;
}

export interface CreatePurchasePaymentPayload {
  purchase_order: number;
  amount: number;
  payment_type: number;
  bank_account?: number | null;
  mfs_account?: number | null;
  central_cash_account?: number | null;
}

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

// Hydrated types for PDF printing
export interface HydratedPurchaseOrderDetail extends Omit<PurchaseOrderDetail, 'product'> {
  product: {
    id: number;
    product_sku: string | null;
    product_name: string;
    current_buying_price?: string;
    // Add other product fields as needed for display
  };
}

export interface HydratedPurchaseOrder extends Omit<PurchaseOrder, 'details' | 'supplier' | 'warehouse' | 'created_by'> {
  details: HydratedPurchaseOrderDetail[];
  supplier: SimpleSupplier;
  warehouse: SimpleWarehouse;
  created_by: MinimalUser;
  total_value: string;
}

// Cancel/Restore response types
export interface CancelOrderResponse {
  status: string;
  message: string;
}

export interface RestoreOrderResponse {
  status: string;
}