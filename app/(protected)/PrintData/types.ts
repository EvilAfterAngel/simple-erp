// app\(protected)\PrintData\types.ts
export interface OrganizationDetails {
    id: number;
    name: string;
    address: string;
    phone: string;
    logo?: string;
}
export interface OrganizationPublicResponse {
    organization: OrganizationDetails;
}

export interface Branch {
    id: number;
    name: string;
    address: string;
    phone_number: string;
    warehouse: number;
    warehouse_name: string;
    is_active: boolean;
    created_by?: number | null;
    created_by_email?: string | null;
    branch_created_at: string;
    branch_updated_at: string;
}


export interface LogoData {
    logoUrl?: string | null;
    companyName?: string | null;
    companyAddress?: string | null;
    companyPhone?: string | null;
}

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}