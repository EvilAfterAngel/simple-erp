// app/(protected)/Sale/challan/types/challanTypes.ts

import { Branch } from "@/app/(protected)/Settings/branch/types/branchtypes";

// Reuse types from invoice if possible
interface SimpleCustomer {
  id: number;
  customer_name: string;
  phone_number1: string;
  address: string;
  total_due: string;
}

// Match your backend Invoice model
interface SimpleInvoice {
  id: number;
  invoice_number: string;
  customer: SimpleCustomer;
  delivery_status: "NONE" | "PAID_BY_CUSTOMER" | "PAID_BY_BRANCH" | "FREE";
  delivery_charge: string;
  delivery_charge_paid: string;
  grand_total: string;
  total_amount: string;
  paid_amount: string;
  due_amount: string;
}

// Match your backend Challan model
export type ChallanStatus =
  | "in_progress"
  | "delivered"
  | "booking"
  | "returned"
  | "exchanged"
  | "cancelled";

// Match your backend ChallanItem.FulfillmentStatus exactly
export type ChallanItemStatus =
  | "BOOKED"
  | "PREPARED"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "PENDING_TRANSFER"
  | "BACKORDERED";

export interface Challan {
  id: number;
  invoice: SimpleInvoice;
  branch: number;
  status: ChallanStatus;
  delivery_date: string | null;
  created_at: string;
  updated_at: string;
  created_by: number;
  created_by_email?: string;

  // These come from the invoice via serializer
  invoice_number?: string;
  invoice_total_amount?: string;
  invoice_paid_amount?: string;
  invoice_due_amount?: string;
}

export interface ChallanItem {
  id: number;
  challan: number;
  invoice_item: number;
  quantity: number;
  status: ChallanItemStatus;
  status_display: string; // From get_status_display()
  notes: string | null;
  created_by: number;
  created_by_email?: string;
  created_at: string;
  updated_at: string;

  // Denormalized fields from related models (from serializer)
  product_name: string;
  product_sku: string;
  invoice_number: string;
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
  ordering?: string;
  status?: ChallanStatus;
  branch?: number;
  date_from?: string;
  date_to?: string;
};

export type ChallanItemListQueryParams = {
  page?: number;
  page_size?: number;
  search?: string;
  ordering?: string;
  challan?: number;
  invoice_item?: number;
  status?: ChallanItemStatus;
};

export type HydratedChallanForPrint = Omit<Challan, "branch"> & {
  items: ChallanItem[];
  branch: Branch | null;
};
