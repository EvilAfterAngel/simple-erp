// app/v1/challan/types/challanTypes.ts

export type ChallanStatus = 'in_progress' | 'delivered' | 'booking' | 'returned' | 'exchanged';

export type ChallanItemStatus = 
  | 'BOOKED' 
  | 'PREPARED' 
  | 'IN_TRANSIT' 
  | 'DELIVERED' 
  | 'PENDING_TRANSFER' 
  | 'BACKORDERED';

export interface Challan {
  id: number;
  invoice: number;
  branch: number;
  status: ChallanStatus;
  delivery_date: string | null;
  created_at: string;
  updated_at: string;
  created_by: number;
  created_by_email?: string;
  invoice_due_amount: number; 
}

export interface ChallanItem {
  product_sku: string;
  id: number;
  challan: number;
  invoice_item: number;

  product_name: string;
  invoice_number: string;
  quantity: number;
  status: 'BOOKED' | 'PREPARED' | 'IN_TRANSIT' | 'DELIVERED' | 'PENDING_TRANSFER' | 'BACKORDERED';
  status_display: string;
  notes: string | null;
  created_by: number;
  created_by_email?: string;
}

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

export interface DetailedChallan extends Challan {
  items: ChallanItem[];
  invoice_number?: string;
  customer_name?: string;
}

export interface UpdateChallanPayload {
  status?: ChallanStatus;
  delivery_date?: string;
}

export interface UpdateChallanItemPayload {
  status?: ChallanItemStatus;
  notes?: string;
}
export type ChallanListQueryParams = {
  page?: number;
  page_size?: number;
  search?: string;
};
export type ChallanItemListQueryParams = {
  page?: number;
  page_size?: number;
  search?: string;
  ordering?: 
    | 'id' | '-id' 
    | 'status' | '-status' 
    | 'challan__id' | '-challan__id';
  challan?: number;
};