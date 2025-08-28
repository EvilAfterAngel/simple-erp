//app/inventory/supplier/types/SupplierTypes.ts

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}
type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export interface Branch {
  id: number;
  name: string;
  created_at?: string;
  updated_at?: string;
}

export interface Supplier {
    id: number;
    created_by: number | null;
    created_by_email: string | null;
    supplier_name: string;
    supplier_address: string;
    supplier_telephone_number: string;
    supplier_balance?: number | string;
    total_purchased: number;
    total_paid: number;
    total_due: number;
    supplier_created_at: string;
    supplier_updated_at: string;
    is_active: boolean;
}

export interface SupplierPaymentDetail {
    id: number;
    created_by: number | null;
    created_by_email: string | null;
    supplier: number;
    purchase_order: number;
    amount_paid: number;
    amount_due: number;
    transaction_type: 'purchased' | 'exchanged' | 'returned' | 'payment';
    return_amount: number | null;
    return_reason: string;
    payment_date: string;
}
