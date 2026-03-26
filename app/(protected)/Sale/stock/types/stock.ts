// app\(protected)\Sale\stock\types\stock.ts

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

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}