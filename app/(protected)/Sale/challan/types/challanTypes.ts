// app/Sale/challan/types/challanTypes.ts

import { Branch } from "@/app/(protected)/Settings/branch/types/branchtypes";



interface SimpleCustomer {
  id: number;
  customer_name: string;
  phone_number1: string;
  address: string;
  total_due: string;
}

// UPDATE: Add missing properties to SimpleInvoice
interface SimpleInvoice {
    delivery_status: string;
    id: number;
    invoice_number: string;
    customer: SimpleCustomer;
    delivery_method?: string; // ADD THIS
    shipping_address?: string; // ADD THIS
    notes?: string; // ADD THIS
}

export type ChallanStatus = 'in_progress' | 'delivered' | 'booking' | 'returned' | 'exchanged' | 'cancelled';

export type ChallanItemStatus = 
  | 'BOOKED' 
  | 'PREPARED' 
  | 'IN_TRANSIT' 
  | 'DELIVERED' 
  | 'PENDING_TRANSFER' 
  | 'BACKORDERED';

export interface Challan {
  invoice_due_amount: string;
  id: number;
  invoice: SimpleInvoice;
  branch: number;
  status: ChallanStatus;
  delivery_date: string | null;
  created_at: string;
  updated_at: string;
  created_by: number;
  created_by_email?: string;
  invoice_paid_amount: string;
  invoice_total_amount: string;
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
  total_price: number;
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
  quantity?: number;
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

export type HydratedChallanForPrint = Omit<Challan, 'branch'> & {
  items: ChallanItem[];
  branch: Branch | null;
};