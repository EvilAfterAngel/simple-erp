// app/(protected)/Sale/quotations/types/quotationType.ts

import {
  MinimalCustomer,
  MinimalBranch,
  MinimalInvoicePayment,
} from "@/app/(protected)/Sale/invoice/types/invoiceType";
import { Product } from "@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType";
import { MinimalUser } from "@/app/(protected)/Settings/users/types/UserTypes";

// ============= ENUMS =============

export type QuotationStatus =
  | "DRAFT"
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CONVERTED"
  | "EXPIRED";

// ============= CORE MODELS =============

export interface Quotation {
  id: number;
  quotation_number: string;
  date_issued: string;
  valid_until: string;
  status: QuotationStatus;
  rejection_reason: string | null;

  // Foreign Keys
  customer: MinimalCustomer;
  branch: MinimalBranch;
  created_by: MinimalUser;

  // Financial
  total_amount: string;

  // Audit
  created_at: string;
  updated_at: string;
  created_by_email: string;

  // Soft Delete (if applicable)
  is_active?: boolean;
}

export interface QuotationItem {
  id: number;
  quotation: number;
  product: Product;
  quantity: number;
  unit_cost: string;
  discount: string;
  total_price: string;

  // Audit
  created_by?: MinimalUser;
  created_at?: string;
  updated_at?: string;
  is_active?: boolean;
}

// ============= PAYLOAD TYPES =============

export interface CreateQuotationItemPayload {
  product_id: number;
  quantity: number;
  unit_cost: string;
  discount?: string;
}

export interface CreateQuotationWithItemsPayload {
  customer_id: number;
  branch_id: number;
  date_issued: string;
  valid_until: string;
  items: CreateQuotationItemPayload[];
}

export interface UpdateQuotationPayload {
  date_issued?: string;
  valid_until?: string;
  status?: QuotationStatus;
  rejection_reason?: string;
}

export interface UpdateQuotationItemPayload {
  quantity?: number;
  unit_cost?: string;
  discount?: string;
}

// ============= RESPONSE TYPES =============

export interface PaginatedQuotationResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Quotation[];
}

export interface PaginatedQuotationItemResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: QuotationItem[];
}

// ============= HYDRATED TYPES (for detail pages) =============

export interface HydratedQuotation extends Quotation {
  items: QuotationItem[];
}

// ============= WORKFLOW RESPONSE TYPES =============

export interface WorkflowResponse {
  status: string;
  message: string;
  quotation?: Quotation;
  invoice?: {
    id: number;
    invoice_number: string;
  };
}
