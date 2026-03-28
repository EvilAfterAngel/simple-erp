// app/(protected)/Inventory/stock/types/stock.ts

export interface Product {
  id: number;
  product_name: string;
  product_sku: string | null;
  description?: string;
  category?: string;
  unit_price?: number;
  [key: string]: any;
}

// Update Warehouse interface to match API response
export interface Warehouse {
  id: number;
  branch: number;
  warehouse_name: string;
  warehouse_address: string;
  warehouse_telephone_number: string | null;
  is_active: boolean;
  created_by: number | null;
  created_by_email?: string | null;
  updated_by?: number | null; // Make this optional with ?
  updated_by_email?: string | null;
  created_at: string;
  created_at_local: string;
  updated_at: string;
  updated_at_local: string;
  deleted_at?: string | null; // ← CHANGE THIS: Make it optional with ?
  branch_name?: string;
}

export interface Stock {
  id: number;
  product: number; // This is the ID
  product_name: string; // From serializer
  product_sku: string; // From serializer
  warehouse: number; // This is the ID
  warehouse_name: string; // From serializer
  quantity: number;
  minimum_quantity: number;
  reorder_quantity: number;
  incoming_stock: number;
  pre_sold_stock: number;
  available_for_sale: number;
  stock_status: "in_stock" | "low_stock" | "out_of_stock";

  // Audit fields
  is_active: boolean;
  created_by?: number;
  created_by_email?: string;
  updated_by?: number;
  updated_by_email?: string;
  created_at?: string;
  created_at_local?: string;
  updated_at?: string;
  updated_at_local?: string;
}

// Since the viewset is read-only, we don't need Create/Update DTOs
// But keep them if you have other views that modify stock
export interface StockCreateDto {
  product: number;
  warehouse: number;
  quantity: number;
  minimum_quantity?: number;
  reorder_quantity?: number;
}

export interface StockUpdateDto {
  quantity?: number;
  minimum_quantity?: number;
  reorder_quantity?: number;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface StockFilters {
  page?: number;
  page_size?: number;
  search?: string;
  warehouse?: string;
  product?: string;
  is_active?: string;
  min_quantity?: string;
  max_quantity?: string;
  ordering?: string;
}

// Stock Transfer types remain the same
export interface StockTransfer {
  id?: number;
  transfer_date: string;
  items: StockTransferItem[];
  from_warehouse: Warehouse;
  to_warehouse: Warehouse;
  is_active: boolean;
  created_by_email?: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface StockTransferItem {
  id: number;
  product: Product;
  quantity: number;
}

export interface StockTransferCreateDto {
  from_warehouse_id: number;
  to_warehouse_id: number;
  items: {
    product_id: number;
    quantity: number;
  }[];
}

export interface StockTransferUpdateDto {
  from_warehouse_id?: number;
  to_warehouse_id?: number;
  items?: {
    product_id: number;
    quantity: number;
  }[];
}
