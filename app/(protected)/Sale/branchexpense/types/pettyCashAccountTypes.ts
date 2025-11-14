// app/Sale/shopexpense/types/pettyCashAccountTypes.ts

// Add this export
export interface PettyCashListQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
}

export interface PettyCash {
  id: number;
  branch: number;
  branch_name: string;
  balance: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}