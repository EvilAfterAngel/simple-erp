// C:\Users\ivo_i\Desktop\Frontend\frontend\types\pos-types\reports.ts
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}
// --- UTILITY TYPES ---
// A utility type for Optional properties
type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
// --- REPORTS ---
// NOTE: All report types look correct as they are read-only and you've mapped them well.

export interface InventoryAudit {
    id: number;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    product: number; // FIX: Default FK serialization is ID
    product_sku: string;
    product_name: string;
    current_purchase_price: number;
    total_purchased_quantity: number;
    total_sold_quantity: number;
    total_damaged_quantity: number;
    manual_count: number;
    last_audit_date: string;
}

export interface InventoryAdjustment {
    id: number;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    product: number; // FIX: Default FK serialization is ID
    warehouse: number; // FIX: Default FK serialization is ID
    quantity: number;
    adjustment_type: 'manual_count' | 'shrinkage' | 'found' | 'other';
    reason: string;
    adjustment_date: string;
}

export interface InventoryReport {
    id: number;
    product: number; // FIX: Default FK serialization is ID
    warehouse: number; // FIX: Default FK serialization is ID
    quantity_in_stock: number;
    quantity_sold: number;
    quantity_returned_by_customer: number;
    quantity_returned_to_supplier: number;
    quantity_damaged: number;
    report_date: string;
}

export interface SaleReport {
    id: number;
    start_date: string;
    end_date: string;
    total_sales: number;
    total_returns: number;
    total_exchanges: number;
    total_payments: number;
    total_profit: number;
    generated_at: string;
}

export interface StockReport {
    id: number;
    start_date: string;
    end_date: string;
    created_at: string;
    items: StockReportItem[]; // NOTE: Correct, this is nested.
}

export interface StockReportItem {
    id: number;
    // report: number; // FIX: This would cause a circular reference. Usually you don't need the parent link here.
    warehouse_name: string;
    total_quantity: number;
}

export interface PurchaseReport {
    id: number;
    start_date: string;
    end_date: string;
    total_purchases_amount: number;
    total_amount_paid: number;
    total_amount_due: number;
    total_returns: number;
    total_exchanges: number;
    generated_at: string;
}

export interface SupplierReport {
    id: number;
    supplier: number; // FIX: Default FK serialization is ID
    total_purchases_amount: number;
    total_amount_paid: number;
    total_amount_due: number;
    report_date: string;
}

export interface WarehouseReport {
    id: number;
    warehouse: number; // FIX: Default FK serialization is ID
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
    total_sales_revenue: number;
    total_purchase_cost: number;
    total_supplier_payments_made: number;
    total_customer_payments_received: number;
    generated_at: string;
}

export interface CustomerReport {
    id: number;
    customer: number; // FIX: Default FK serialization is ID
    total_sales_amount: number;
    total_paid_by_customer: number;
    current_due_balance: number;
    report_date: string;
}

export interface ProductPerformanceReport {
    id: number;
    product: number; // FIX: Default FK serialization is ID
    total_units_sold: number;
    total_units_returned_by_customer: number;
    total_units_exchanged_by_customer: number;
    report_date: string;
}

export interface InventoryValuationReport {
    id: number;
    product: number; // FIX: Default FK serialization is ID
    warehouse: number; // FIX: Default FK serialization is ID
    quantity: number;
    unit_cost: number;
    total_value: number;
    report_date: string;
}

export interface PaymentReport {
    id: number;
    report_type: string;
    total_amount: number;
    report_date: string;
}

