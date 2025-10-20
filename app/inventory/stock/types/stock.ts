// app\inventory\stock\types\stock.ts

export interface Product {
  id: number;
  product_name: string;
  product_sku: string | null;
  description?: string;
  category?: string;
  unit_price?: number;
  [key: string]: any;
}

export interface Warehouse {
  id: number;
  warehouse_name: string;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  [key: string]: any;
}

export interface Stock {
  id: number;
  product: Product;
  warehouse: Warehouse;
  quantity: number;
  minimum_quantity: number;
  reorder_quantity: number;
  incoming_stock: number;
  pre_sold_stock: number;
  available_for_sale: number;
  [key: string]: any;
}

export interface StockCreateDto {
  product_id: number;
  warehouse_id: number;
  quantity: number;
  minimum_quantity?: number;
  reorder_quantity?: number;
  incoming_stock?: number;
  pre_sold_stock?: number;
  available_for_sale?: number;
}

export interface StockUpdateDto {
  quantity?: number;
  minimum_quantity?: number;
  reorder_quantity?: number;
  incoming_stock?: number;
  pre_sold_stock?: number;
  available_for_sale?: number;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface StockTransfer {
    id?: number;
    transfer_date: string;
    quantity: number;
    product: Product;
    from_warehouse: Warehouse;
    to_warehouse: Warehouse;
    created_by_email?: string;
}

export interface StockTransferCreateDto {
  product_id: number;
  from_warehouse_id: number;
  to_warehouse_id: number;
  quantity: number;
}

export interface StockTransferUpdateDto {
    from_warehouse_id?: number;
    to_warehouse_id?: number;
    product_id?: number;
    quantity?: number;
}

interface StockTransferListProps {
  openForm: () => void;
  refreshKey?: number;
}