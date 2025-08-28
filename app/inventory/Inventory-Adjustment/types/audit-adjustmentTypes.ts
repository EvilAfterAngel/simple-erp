// app/inventory/Inventory-Audit/types/audit-adjustmentTypes.ts

// A generic structure for paginated API responses from your Django backend
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// Represents a single Inventory Adjustment record, designed for display
export interface InventoryAdjustment {
  id: number;
  product: number; // The product ID
  product_name: string; // Included for display
  product_sku: string; // Included for display
  warehouse: number; // The warehouse ID
  warehouse_name: string; // Included for display
  quantity: number;
  adjustment_type: string; // e.g., 'shrinkage', 'found'
  reason: string;
  adjustment_date: string; // ISO date string
  created_by_email: string;
}

// A payload structure for creating a new adjustment
export interface CreateInventoryAdjustmentPayload {
  product: number;
  warehouse: number;
  quantity: number;
  adjustment_type: string;
  reason: string;
}

// Minimal product structure for selection dropdowns/comboboxes
export interface ProductForSelect {
  id: number;
  product_name: string;
  product_sku: string;
}

// Minimal warehouse structure for selection dropdowns
export interface WarehouseForSelect {
  id: number;
  warehouse_name: string;
}

// The choices for the adjustment type dropdown, matching the Django model
export const ADJUSTMENT_TYPE_CHOICES = [
  { value: 'manual_count', label: 'Manual Count Correction' },
  { value: 'shrinkage', label: 'Shrinkage / Theft' },
  { value: 'found', label: 'Found Stock' },
  { value: 'other', label: 'Other' },
];