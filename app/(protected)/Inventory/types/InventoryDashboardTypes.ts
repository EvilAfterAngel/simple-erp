// Define the specific shapes for our chart data
export interface StockValueByWarehouseData {
  warehouse__warehouse_name: string;
  value: number;
}

export interface BestSellingProductData {
  product__product_name: string;
  total_sold: number;
}

export interface TopDamagedProductData {
  product__product_name: string;
  total_damaged: number;
}

export interface TopSupplierData {
  supplier_name: string;
  purchase_value: number;
}


// Now use these specific types in the main dashboard data type
export interface KpiData {
  total_inventory_value: number;
  total_skus: number;
  low_stock_items_count: number;
  out_of_stock_items_count: number;
  open_po_value: number;
}

export interface OperationalStatusData {
  grns_pending_review_count: number;
  grns_pending_approval_count: number;
  draft_pos_to_review_count: number;
  pending_return_claims_count: number;
}

export interface InsightsData {
  top_suppliers: TopSupplierData[];
  top_damaged_products: TopDamagedProductData[];
  best_selling_products: BestSellingProductData[];
  stock_value_by_warehouse: StockValueByWarehouseData[];
}

export interface InventoryDashboardData {
  kpis: KpiData;
  operational_status: OperationalStatusData;
  insights: InsightsData;
}

export interface UserData {
  id: number;
  email: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean; // Add this line
  first_name: string;
  last_name: string;
  date_joined: string;
  last_login: string;
  department: {
    id: number;
    department_name: string;
  } | null;
  groups: Array<{
    id: number;
    name: string;
  }>;
  // Add any other user properties your backend returns
}