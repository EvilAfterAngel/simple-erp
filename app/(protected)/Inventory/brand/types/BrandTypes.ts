//app\(protected)\Inventory\brand\types\BrandTypes.ts
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface Branch {
  id: number;
  name: string;
  created_at?: string;
  updated_at?: string;
}

export interface Brand {
    id: number;
    created_by_email: string | null;
    brand_name: string;
    supplier: number;
    supplier_name: string;
    brand_created_at: string;
    brand_updated_at: string;
}