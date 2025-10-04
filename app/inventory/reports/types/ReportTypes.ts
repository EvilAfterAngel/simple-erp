// app/reports/types/ReportTypes.ts

import { Product } from "../../product-catalogs/ProductTypes/ProductType";


export interface CreatedBy {
    id: number;
    emp_id: string;
    email: string;
    full_name: string;
}

export interface InventoryReport {
    warehouse_name: any;
    product_name: any;
    id: number;
    product: number;
    warehouse: number;
    quantity_in_stock: number;
    quantity_sold: number;
    quantity_returned_by_customer: number;
    quantity_returned_to_supplier: number;
    quantity_damaged: number;
    report_date: string;
}

export interface SupplierReport {
    id: number;
    supplier: number;
    supplier_name: string;
    supplier_telephone_number: string;
    supplier_address: string;
    total_purchases_amount: string;
    total_amount_paid: string;
    total_amount_due: string;
    report_date: string;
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

export interface InventoryValuationReport {
    id: number;
    product: Product;
    warehouse: Warehouse;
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

export interface StockReport {
    id: number;
    report_date: string;
    created_at: string;
    items: StockReportItem[];
}

export interface StockReportItem {
    product_name: string;
    product_sku: string;
    warehouse_name: string;
    quantity: number;
}


export interface InventoryAudit {
    id: number;
    product: number;
    product_sku: string;
    product_name: string;
    created_by: CreatedBy;
    created_by_email: string;
    current_purchase_price: string;
    total_purchased_quantity: number;
    total_sold_quantity: number;
    total_damaged_quantity: number;
    manual_count: string;
    last_audit_date: string;
    created_at: string;
    updated_at: string;
}

export interface InventoryAuditsResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: InventoryAudit[];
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

export interface SaleReportsResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: SaleReport[];
}

export interface Warehouse {
  id: number;
  created_by_email: string;
  warehouse_name: string;
  warehouse_address: string;
  warehouse_telephone_number: string;
  warehouse_image: string | null;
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

export interface WarehouseReportsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: WarehouseReport[];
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

export interface PurchaseReportsResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: PurchaseReport[];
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

export interface FinancialReportsResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: FinancialReport[];
}

export interface ProductPerformanceReport {
    id: number;
    total_units_sold: number;
    total_units_returned_by_customer: number;
    total_units_exchanged_by_customer: number;
    report_date: string;
    product: number;
}