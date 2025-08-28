//app/pos/shopexpense/types/pettyCashAccountTypes.ts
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