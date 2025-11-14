// C:\Users\ivo_i\Desktop\ERP\frontend\erp\app\(protected)\Accounts\reports\types\reporttypes.ts

export interface InventoryReport {
  id: number;
  product: number;
  warehouse: number;
  quantity_in_stock: number;
  quantity_sold: number;
  quantity_returned_by_customer: number;
  quantity_returned_to_supplier: number;
  quantity_damaged: number;
  report_date: string;
  product_name?: string;
  product_sku?: string;
  warehouse_name?: string;
}

export interface SaleReport {
  id: number;
  start_date: string;
  end_date: string;
  total_sales: string;
  total_returns: string;
  total_exchanges: string;
  total_payments: string;
  total_profit: string;
  generated_at: string;
}

export interface StockReportItem {
  id: number;
  report: number;
  product: number;
  warehouse: number;
  quantity: number;
  product_name?: string;
  product_sku?: string;
  warehouse_name?: string;
}

export interface StockReport {
  id: number;
  report_date: string;
  created_at: string;
  items: StockReportItem[];
  total_unique_locations?: number;
}

export interface PurchaseReport {
  id: number;
  start_date: string;
  end_date: string;
  total_purchases_amount: string;
  total_amount_paid: string;
  total_amount_due: string;
  total_returns: string;
  total_exchanges: string;
  generated_at: string;
}

export interface SupplierReport {
  id: number;
  supplier: number;
  total_purchases_amount: string;
  total_amount_paid: string;
  total_amount_due: string;
  report_date: string;
  supplier_name?: string;
  supplier_telephone_number?: string;
  supplier_address?: string;
}

export interface Warehouse {
  id: number;
  created_by_email: string;
  warehouse_name: string;
  warehouse_address: string;
  warehouse_telephone_number: string;
  warehouse_created_at: string;
  warehouse_updated_at: string;
  is_active: boolean;
  created_by: number;
}

export interface WarehouseReport {
  id: number;
  warehouse: Warehouse;
  report_date: string;
  total_products_in_stock: number;
  total_sold_from_warehouse: number;
  total_returned_to_warehouse: number;
  total_supplier_returned_from_warehouse: number;
  total_damaged_in_warehouse: number;
}

export interface FinancialReport {
  id: number;
  start_date: string;
  end_date: string;
  total_sales_revenue: string;
  total_purchase_cost: string;
  total_supplier_payments_made: string;
  total_customer_payments_received: string;
  generated_at: string;
}

export interface CustomerReport {
  id: number;
  customer: number;
  customer_name: string;
  customer_phone_number: string;
  total_sales_amount: string;
  total_paid_by_customer: string;
  current_due_balance: string;
  report_date: string;
}

export interface ProductPerformanceReport {
  id: number;
  product: number;
  total_units_sold: number;
  total_units_returned_by_customer: number;
  total_units_exchanged_by_customer: number;
  report_date: string;
  product_name?: string;
  product_sku?: string;
}

export interface InventoryValuationReport {
  id: number;
  product: number;
  warehouse: number;
  quantity: number;
  unit_cost: string;
  total_value: string;
  report_date: string;
}

export interface PaymentReport {
  id: number;
  report_type: string;
  total_amount: string;
  report_date: string;
}

export interface TransactionReport {
  id: number;
  start_date: string;
  end_date: string;
  total_sales: string;
  total_refunds: string;
  total_supplier_payments: string;
  total_expenses: string;
  total_income: string;
  total_transfers: string;
  generated_at: string;
}

// Generic Paginated Response Type
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// List Response Types
export interface InventoryReportListResponse extends PaginatedResponse<InventoryReport> {}

export interface SaleReportListResponse extends PaginatedResponse<SaleReport> {}

export interface StockReportListResponse extends PaginatedResponse<StockReport> {}

export interface PurchaseReportListResponse extends PaginatedResponse<PurchaseReport> {}

export interface SupplierReportListResponse extends PaginatedResponse<SupplierReport> {}

export interface WarehouseReportListResponse extends PaginatedResponse<WarehouseReport> {}

export interface FinancialReportListResponse extends PaginatedResponse<FinancialReport> {}

export interface CustomerReportListResponse extends PaginatedResponse<CustomerReport> {}

export interface ProductPerformanceReportListResponse extends PaginatedResponse<ProductPerformanceReport> {}

export interface InventoryValuationReportListResponse extends PaginatedResponse<InventoryValuationReport> {}

export interface PaymentReportListResponse extends PaginatedResponse<PaymentReport> {}

export interface TransactionReportListResponse extends PaginatedResponse<TransactionReport> {}

// Generate Report Payload Types
export interface GenerateDateRangeReportPayload {
  start_date: string;
  end_date: string;
}

export interface GenerateSingleDateReportPayload {
  report_date?: string;
}

export interface GenerateGenericReportPayload {
  // No specific fields needed for generic reports
}

// Filter Types
export interface ReportFilters {
  search?: string;
  start_date?: string;
  end_date?: string;
  report_date?: string;
  product?: number;
  warehouse?: number;
  supplier?: number;
  customer?: number;
  report_type?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
}

// Response Types for Generate Actions
export interface GenerateReportResponse {
  status: string;
}

export interface GenerateReportErrorResponse {
  error: string;
}