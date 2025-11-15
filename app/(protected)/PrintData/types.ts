// app\(protected)\PrintData\types.ts
export interface OrganizationDetails {
    id: number;
    name: string;
    address: string;
    phone: string;
    logo?: string;
}

export interface Branch {
  id: number;
  name: string;
  address: string;
  phone_number: string;
  warehouse: number;
  warehouse_name: string;
  created_by: number;
  created_by_email: string;
  branch_created_at: string;
  branch_updated_at: string;
  is_active: boolean;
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