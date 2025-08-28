// app/pos/challan/types/challanTypes.ts

/**
 * Represents the possible statuses of a Challan (Delivery Note).
 * This corresponds to the STATUS_CHOICES in the Django Challan model.
 */
export type ChallanStatus = 'in_progress' | 'delivered' | 'booking' | 'returned' | 'exchanged';

/**
 * Represents the detailed fulfillment status of a single item on a Challan.
 * This corresponds to the FulfillmentStatus choices in the Django ChallanItem model.
 */
export type ChallanItemStatus = 
  | 'BOOKED' 
  | 'PREPARED' 
  | 'IN_TRANSIT' 
  | 'DELIVERED' 
  | 'PENDING_TRANSFER' 
  | 'BACKORDERED';

// --- MAIN TYPES ---

/**
 * Represents a Challan (Delivery Note).
 * It is automatically created when an Invoice is made.
 * Its main purpose is to track the delivery of all items on that invoice.
 */
export interface Challan {
  id: number;
  invoice: number; // The ID of the associated Invoice
  branch: number;   // The ID of the branch handling the delivery
  status: ChallanStatus;
  delivery_date: string | null; // ISO 8601 date string, or null if not yet delivered
  created_at: string;
  updated_at: string;
  created_by: number;
  created_by_email?: string;
}

/**
 * Represents a single line item on a Challan.
 * It tracks the fulfillment journey of one specific product from an InvoiceItem.
 */
export interface ChallanItem {
  product_sku: string;
  id: number;
  challan: number;      // The ID of the parent Challan
  invoice_item: number; // The ID of the original InvoiceItem this fulfills

  // Read-only fields provided by the serializer for convenience
  product_name: string;
  invoice_number: string;
  quantity: number; // Quantity is read-only as it's synced from the InvoiceItem

  // The key updatable field for warehouse staff
  status: ChallanItemStatus;
  status_display: string; // A human-readable version of the status (e.g., "Booked (Ready for Picking)")
  
  notes: string | null; // Internal notes for the delivery team
  created_by: number;
  created_by_email?: string;
}


// --- API RESPONSE TYPES ---

export interface ChallanListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Challan[];
}

export interface ChallanItemListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ChallanItem[];
}


// --- UI HELPER TYPE ---

/**
 * A composite type that's perfect for a Challan Detail page UI.
 * It combines the parent Challan with its array of items.
 */
export interface DetailedChallan extends Challan {
  items: ChallanItem[];
  // You can add more denormalized data here as needed, e.g., from the associated invoice
  invoice_number?: string;
  customer_name?: string;
}


// --- API PAYLOAD TYPES (for POST/PATCH requests) ---

/**
 * There is NO CreateChallanPayload because Challans are created
 * automatically by the backend when an Invoice is created.
 */

/**
 * Payload for updating the status or delivery date of an entire Challan.
 * This would be used when the whole order is marked as "Delivered".
 */
export interface UpdateChallanPayload {
  status?: ChallanStatus;
  delivery_date?: string; // Should be in "YYYY-MM-DDTHH:MM:SSZ" format
}

/**
 * Payload for updating a single ChallanItem.
 * This is the most common operation, used by warehouse staff to update the
 * status of one item as it moves through the fulfillment process.
 */
export interface UpdateChallanItemPayload {
  status?: ChallanItemStatus;
  notes?: string;
}