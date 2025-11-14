// app/(protected)/Sale/quotations/types/quotationType.ts

import { MinimalUser, MinimalCustomer, MinimalBranch } from "@/app/(protected)/Sale/invoice/types/invoiceType";
import { Product } from "@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType";

// A Quotation has its own specific set of statuses
export type QuotationStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CONVERTED' | 'EXPIRED';

export interface Quotation {
  created_by_email: string;
  id: number;
  quotation_number: string;
  date_issued: string;
  valid_until: string;
  status: QuotationStatus;
  rejection_reason: string | null;
  customer: MinimalCustomer;
  branch: MinimalBranch;
  created_by: MinimalUser;
  total_amount: string;
  created_at: string;
  updated_at: string;
}

export interface QuotationItem {
  id: number;
  quotation: number;
  product: Product;
  quantity: number;
  unit_cost: string;
  discount: string;
  total_price: string;
}

// For paginated API responses from the backend
export interface PaginatedQuotationResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Quotation[];
}

// Payload for creating a new Quotation with its items
export type CreateQuotationItemPayload = {
  product_id: number;
  quantity: number;
  unit_cost: string;
  discount: string;
}

export type CreateQuotationWithItemsPayload = {
  customer_id: number;
  branch_id: number;
  date_issued: string;
  valid_until: string;
  items: CreateQuotationItemPayload[];
}