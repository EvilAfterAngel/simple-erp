// app/Inventory/Inventory-Audit/types/audit-adjustmentTypes.ts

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
  adjustment_date: string;
  created_by_email: string;
}

export interface CreateInventoryAdjustmentPayload {
  product: number;
  warehouse: number;
  quantity: number;
  adjustment_type: string;
  reason: string;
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
];