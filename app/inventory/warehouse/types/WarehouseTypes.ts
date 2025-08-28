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
    is_active: boolean; // Added if Branch also has is_active
}

export interface Warehouse {
    id: number;
    created_by: number | null;
    created_by_email: string | null;
    warehouse_name: string;
    warehouse_address: string;
    warehouse_telephone_number: string;
    warehouse_created_at: string;
    warehouse_updated_at: string;
    is_active: boolean;
}

// Optional: If you need a version where some fields are optional
export interface WarehouseCreatePayload extends Optional<Warehouse, 
    'id' | 'created_by' | 'created_by_email' | 
    'warehouse_created_at' | 'warehouse_updated_at' | 'is_active'> {
    // You can add specific overrides here if needed
    is_active?: boolean; // Make optional for creation
}