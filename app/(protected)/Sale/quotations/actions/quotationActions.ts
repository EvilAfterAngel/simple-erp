// app/(protected)/Sale/quotations/actions/quotationActions.ts
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import * as T from "../types/quotationType";
import {
  PaginatedResponse,
  Invoice,
} from "@/app/(protected)/Sale/invoice/types/invoiceType";
import { getValidAccessToken } from "@/lib/auth";
import { API_BASE_URL } from "@/config/defaults";

// ============= SCHEMAS =============

const createQuotationItemSchema = z.object({
  product_id: z.number().int().positive(),
  quantity: z.number().int().positive(),
  unit_cost: z.string().min(1, "Unit cost is required"),
  discount: z.string().optional().default("0.00"),
});

const createQuotationSchema = z
  .object({
    customer_id: z.number().int().positive("Customer is required"),
    branch_id: z.number().int().positive("Branch is required"),
    date_issued: z
      .string()
      .regex(
        /^\d{4}-\d{2}-\d{2}$/,
        "Invalid date format (YYYY-MM-DD required)",
      ),
    valid_until: z
      .string()
      .regex(
        /^\d{4}-\d{2}-\d{2}$/,
        "Invalid date format (YYYY-MM-DD required)",
      ),
    items: z
      .array(createQuotationItemSchema)
      .min(1, "At least one item is required"),
  })
  .refine((data) => new Date(data.valid_until) >= new Date(data.date_issued), {
    message: "Valid until date must be on or after the issue date",
    path: ["valid_until"],
  });

const rejectQuotationSchema = z.object({
  rejection_reason: z.string().min(1, "Rejection reason is required"),
});

// ============= UTILITIES =============

const ensureTrailingSlash = (url: string) =>
  url.endsWith("/") ? url : `${url}/`;

async function handleApiError(response: Response): Promise<never> {
  let errorMessage = `API Error: ${response.status} ${response.statusText}`;
  try {
    const errorData = await response.json();
    if (
      response.status === 400 &&
      typeof errorData === "object" &&
      errorData !== null
    ) {
      errorMessage = Object.entries(errorData)
        .map(
          ([key, value]) =>
            `${key}: ${Array.isArray(value) ? value.join(", ") : value}`,
        )
        .join("; ");
    } else {
      errorMessage = errorData?.detail || JSON.stringify(errorData);
    }
  } catch (e) {
    // Ignore parsing errors
  }
  throw new Error(errorMessage);
}

async function apiFetch(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) throw new Error("Authentication failed: No access token.");

  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${accessToken}`);

  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const cleanEndpoint = endpoint.startsWith("/") ? endpoint.slice(1) : endpoint;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) return handleApiError(response);
  return response;
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
}

async function fetchPaginatedData<T>(
  endpoint: string,
  params?: URLSearchParams,
): Promise<PaginatedResponse<T>> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ""}`);
  return response.json();
}

// ============= CONSTANTS =============

const quotationsEndpoint = "pos/quotations/";
const quotationItemsEndpoint = "pos/quotation-items/";

// ============= QUOTATION ACTIONS =============

export const getQuotations = async (queryParams?: {
  [key: string]: string | number;
}): Promise<PaginatedResponse<T.Quotation>> => {
  const params = new URLSearchParams();
  if (queryParams) {
    Object.entries(queryParams).forEach(([key, value]) => {
      params.append(key, String(value));
    });
  }
  return fetchPaginatedData<T.Quotation>(quotationsEndpoint, params);
};

export const getQuotationById = async (id: number): Promise<T.Quotation> => {
  return fetchItemById<T.Quotation>(quotationsEndpoint, id);
};

export const createQuotation = async (
  data: T.CreateQuotationWithItemsPayload,
): Promise<T.Quotation> => {
  const validatedData = createQuotationSchema.parse(data);
  const response = await apiFetch(quotationsEndpoint, {
    method: "POST",
    body: JSON.stringify(validatedData),
  });

  revalidatePath("/Sale/quotations");
  return response.json();
};

export const updateQuotation = async (
  id: number,
  data: Partial<T.CreateQuotationWithItemsPayload>,
): Promise<T.Quotation> => {
  const formattedEndpoint = ensureTrailingSlash(quotationsEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });

  revalidatePath("/Sale/quotations");
  revalidatePath(`/Sale/quotations/${id}`);
  return response.json();
};

export const deleteQuotation = async (id: number): Promise<void> => {
  const formattedEndpoint = ensureTrailingSlash(quotationsEndpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: "DELETE" });
  revalidatePath("/Sale/quotations");
};

// ============= QUOTATION ITEM ACTIONS =============

export const getQuotationItemsByQuotation = async (
  quotationId: number,
): Promise<T.QuotationItem[]> => {
  const params = new URLSearchParams({ quotation: quotationId.toString() });
  const response = await fetchPaginatedData<T.QuotationItem>(
    quotationItemsEndpoint,
    params,
  );
  return response.results || [];
};

export const getQuotationItemById = async (
  id: number,
): Promise<T.QuotationItem> => {
  return fetchItemById<T.QuotationItem>(quotationItemsEndpoint, id);
};

export const createQuotationItem = async (
  data: T.CreateQuotationItemPayload & { quotation: number },
): Promise<T.QuotationItem> => {
  const response = await apiFetch(quotationItemsEndpoint, {
    method: "POST",
    body: JSON.stringify(data),
  });

  revalidatePath(`/Sale/quotations/${data.quotation}`);
  return response.json();
};

export const updateQuotationItem = async (
  id: number,
  data: Partial<T.CreateQuotationItemPayload>,
): Promise<T.QuotationItem> => {
  const formattedEndpoint = ensureTrailingSlash(quotationItemsEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });

  const updatedItem = await response.json();
  revalidatePath(`/Sale/quotations/${updatedItem.quotation}`);
  return updatedItem;
};

export const deleteQuotationItem = async (id: number): Promise<void> => {
  const item = await getQuotationItemById(id);
  const formattedEndpoint = ensureTrailingSlash(quotationItemsEndpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: "DELETE" });
  revalidatePath(`/Sale/quotations/${item.quotation}`);
};

// ============= QUOTATION WORKFLOW ACTIONS =============

export const approveQuotation = async (
  quotationId: number,
): Promise<T.Quotation> => {
  const formattedEndpoint = ensureTrailingSlash(quotationsEndpoint);
  const url = `${formattedEndpoint}${quotationId}/approve/`;
  const response = await apiFetch(url, { method: "POST" });

  revalidatePath("/Sale/quotations");
  revalidatePath(`/Sale/quotations/${quotationId}`);
  return response.json();
};

export const rejectQuotation = async (
  quotationId: number,
  rejection_reason: string,
): Promise<T.Quotation> => {
  const validatedData = rejectQuotationSchema.parse({ rejection_reason });

  const formattedEndpoint = ensureTrailingSlash(quotationsEndpoint);
  const url = `${formattedEndpoint}${quotationId}/reject/`;
  const response = await apiFetch(url, {
    method: "POST",
    body: JSON.stringify(validatedData),
  });

  revalidatePath("/Sale/quotations");
  revalidatePath(`/Sale/quotations/${quotationId}`);
  return response.json();
};

export const convertQuotationToInvoice = async (
  quotationId: number,
): Promise<Invoice> => {
  const formattedEndpoint = ensureTrailingSlash(quotationsEndpoint);
  const url = `${formattedEndpoint}${quotationId}/convert-to-invoice/`;
  const response = await apiFetch(url, { method: "POST" });

  revalidatePath("/Sale/quotations");
  revalidatePath("/Sale/invoice");
  return response.json();
};

// ============= SOFT DELETE & RESTORE ACTIONS =============

export const softDeleteQuotation = async (
  quotationId: number,
): Promise<{ status: string; message: string }> => {
  const formattedEndpoint = ensureTrailingSlash(quotationsEndpoint);
  const url = `${formattedEndpoint}${quotationId}/soft_delete/`;

  const response = await apiFetch(url, { method: "POST" });

  revalidatePath("/Sale/quotations");
  revalidatePath(`/Sale/quotations/${quotationId}`);
  return response.json();
};

export const restoreQuotation = async (
  quotationId: number,
): Promise<{ status: string; message: string }> => {
  const formattedEndpoint = ensureTrailingSlash(quotationsEndpoint);
  const url = `${formattedEndpoint}${quotationId}/restore/`;

  const response = await apiFetch(url, { method: "POST" });

  revalidatePath("/Sale/quotations");
  revalidatePath(`/Sale/quotations/${quotationId}`);
  return response.json();
};

// ============= ORGANIZATION DATA (Keep as is) =============

const ORG_ADMIN_ENDPOINT = "organization/organizations/admin/";

interface PaginatedAdminResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

interface AdminOrganization {
  id: number;
  name: string;
  address: string;
  phone: string;
  logo: string | null;
}

export const getOrganizationLogoUrl = async (): Promise<string | null> => {
  try {
    const response = await apiFetch(ORG_ADMIN_ENDPOINT);
    const data: PaginatedAdminResponse<AdminOrganization> =
      await response.json();

    if (data.results && data.results.length > 0) {
      return data.results[0].logo;
    }
    return null;
  } catch (error) {
    console.error("Error fetching organization logo:", error);
    return null;
  }
};

const ORG_PUBLIC_ENDPOINT = "organization/organizations/";

interface Organization {
  id: number;
  name: string;
  address: string;
  phone: string;
  logo: string | null;
}

export const getcompanyData = async (): Promise<Organization[]> => {
  const response = await apiFetch(ORG_PUBLIC_ENDPOINT);
  const data = await response.json();
  return data.results;
};
