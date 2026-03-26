// app\(protected)\Inventory\Inventory-Adjustment\types\audit-adjustmentTypes.ts

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface InventoryAdjustment {
  id: number;
  product: number;
  product_name: string;
  product_sku: string;
  warehouse: number;
  warehouse_name: string;
  quantity: number;
  adjustment_type: string;
  reason: string;
  is_active: boolean;
  created_at: string;  // Replaced adjustment_date with created_at
  created_by_email: string;
  updated_by_email?: string;  // Optional, might not always be present
  updated_at?: string;  // Optional, for tracking last update
  deleted_at?: string | null;  // Optional, for soft delete tracking
}

export interface CreateInventoryAdjustmentPayload {
  product: number;
  warehouse: number;
  quantity: number;
  adjustment_type: string;
  reason: string;
  // Note: is_active, created_at, created_by, etc. are set by the backend
}

export interface ProductForSelect {
  id: number;
  product_name: string;
  product_sku: string;
}

export interface WarehouseForSelect {
  id: number;
  warehouse_name: string;
}

export const ADJUSTMENT_TYPE_CHOICES = [
  { value: 'manual_count', label: 'Manual Count Correction' },
  { value: 'shrinkage', label: 'Shrinkage / Theft' },
  { value: 'found', label: 'Found Stock' },
  { value: 'other', label: 'Other' },
] as const;

export type AdjustmentType = typeof ADJUSTMENT_TYPE_CHOICES[number]['value'];

// Optional: If you want to add filtering options
export interface InventoryAdjustmentFilters {
  warehouse?: number;
  product?: number;
  adjustment_type?: AdjustmentType;
  is_active?: boolean;
  date_from?: string;
  date_to?: string;
}

// Optional: For sorting
export interface InventoryAdjustmentSort {
  field: keyof InventoryAdjustment;
  direction: 'asc' | 'desc';
}