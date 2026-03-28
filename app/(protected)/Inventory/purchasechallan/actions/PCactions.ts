// app/(protected)/Inventory/purchasechallan/actions/PCactions.ts

"use server";

import { revalidatePath } from "next/cache";
import { API_BASE_URL } from "@/config/defaults";
import { getValidAccessToken } from "@/lib/auth";
import * as T from "../types/PCtype";
import { getGrn } from "../../grn/actions/GRNactions";
import { getActiveOrganization } from "@/app/(protected)/Settings/organization/actions/organization";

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
  } catch (e) {}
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
  if (response.status === 204) return response;
  return response;
}

async function fetchPaginatedData<T>(
  endpoint: string,
  params?: URLSearchParams,
): Promise<T.PaginatedResponse<T>> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ""}`);
  return response.json() as Promise<T.PaginatedResponse<T>>;
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json() as Promise<T>;
}

const purchaseChallanEndpoint = "inventory/purchase-challans/";
const purchaseChallanItemEndpoint = "inventory/purchase-challan-items/";
const revalidateChallanPath = "inventory/purchasechallan";
const revalidateChallanItemPath = "inventory/purchasechallanitem";

export const getPurchaseChallans = async (
  params?: URLSearchParams,
): Promise<T.PaginatedResponse<T.PurchaseChallan>> => {
  return fetchPaginatedData<T.PurchaseChallan>(purchaseChallanEndpoint, params);
};

export const getPurchaseChallan = async (
  id: number,
): Promise<T.PurchaseChallan> => {
  return fetchItemById<T.PurchaseChallan>(purchaseChallanEndpoint, id);
};

export const getPurchaseChallanItems = async (
  params?: URLSearchParams,
): Promise<T.PaginatedPurchaseChallanItems> => {
  const response = await apiFetch(
    `${purchaseChallanItemEndpoint}?${params?.toString() || ""}`,
  );
  return response.json() as Promise<T.PaginatedPurchaseChallanItems>;
};

export const getPurchaseChallanItem = async (
  id: number,
): Promise<T.PurchaseChallanItem> => {
  const formattedEndpoint = ensureTrailingSlash(purchaseChallanItemEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json() as Promise<T.PurchaseChallanItem>;
};

export const createPurchaseChallanItem = async (
  data: T.PurchaseChallanItemCreateRequest,
): Promise<T.PurchaseChallanItem> => {
  const response = await apiFetch(purchaseChallanItemEndpoint, {
    method: "POST",
    body: JSON.stringify(data),
  });
  revalidatePath(revalidateChallanItemPath);
  return response.json() as Promise<T.PurchaseChallanItem>;
};

export const updatePurchaseChallanItem = async (
  id: number,
  data: T.PurchaseChallanItemUpdateRequest,
): Promise<T.PurchaseChallanItem> => {
  const formattedEndpoint = ensureTrailingSlash(purchaseChallanItemEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
  revalidatePath(revalidateChallanItemPath);
  return response.json() as Promise<T.PurchaseChallanItem>;
};

export const deletePurchaseChallanItem = async (id: number): Promise<void> => {
  const formattedEndpoint = ensureTrailingSlash(purchaseChallanItemEndpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, {
    method: "DELETE",
  });
  revalidatePath(revalidateChallanItemPath);
};

// Soft delete operations for Purchase Challan
export const softDeletePurchaseChallan = async (
  id: number,
): Promise<T.PurchaseChallan> => {
  const formattedEndpoint = ensureTrailingSlash(purchaseChallanEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/soft_delete/`, {
    method: "POST",
  });
  revalidatePath(revalidateChallanPath);
  return response.json() as Promise<T.PurchaseChallan>;
};

export const restorePurchaseChallan = async (
  id: number,
): Promise<T.PurchaseChallan> => {
  const formattedEndpoint = ensureTrailingSlash(purchaseChallanEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/restore/`, {
    method: "POST",
  });
  revalidatePath(revalidateChallanPath);
  return response.json() as Promise<T.PurchaseChallan>;
};

// CORRECTED: Updated getPurchaseChallanPrintData function
export async function getPurchaseChallanPrintData(
  challanId: number,
): Promise<T.PurchaseChallanPrintData> {
  try {
    // Get the purchase challan first (this contains warehouse info)
    const challan = await getPurchaseChallan(challanId);

    // Get organization data (handle null case)
    const organizationData = await getActiveOrganization();

    // Check if organization exists
    if (!organizationData) {
      throw new Error("No active organization found");
    }

    // Get the GRN data to get the purchase order and supplier information
    // Note: The GRN ID might be the same as challan ID or different based on your backend
    const grnData = await getGrn(challanId);

    // Build the purchase order with supplier from GRN data
    const purchaseOrderWithSupplier = {
      id: grnData.purchase_order?.id || 0,
      order_number:
        grnData.purchase_order?.order_number || challan.order_number,
      status: grnData.purchase_order?.status || challan.status,
      supplier: grnData.purchase_order?.supplier || {
        id: 0,
        supplier_name: "N/A",
        supplier_address: "",
        supplier_telephone_number: "",
        is_active: true,
        supplier_balance: "0",
        total_purchased: "0",
        total_paid: "0",
        total_due: "0",
      },
    };

    // Build the final data structure
    const finalData: T.PurchaseChallanPrintData = {
      organization: organizationData,
      warehouse: {
        id: challan.warehouse,
        warehouse_name: challan.warehouse_name,
        warehouse_address: "",
        warehouse_telephone_number: "",
        is_active: true,
        created_at: "",
        updated_at: "",
        deleted_at: null,
      },
      status: challan.status,
      delivery_date: challan.delivery_date || new Date().toISOString(),
      goodsReceiptNote: {
        notes: grnData.notes || null,
        reviewed_by: grnData.reviewed_by || null,
        items:
          grnData.items ||
          challan.items.map((item) => ({
            id: item.id,
            product_name: item.product_name,
            product_sku: item.product_sku,
            ordered_quantity: item.quantity,
            quantity_received: item.quantity,
            quantity_damaged: 0,
            created_at: item.created_at,
            updated_at: item.updated_at,
            created_by: null,
          })),
        purchase_order: purchaseOrderWithSupplier,
      },
    };

    return finalData;
  } catch (error) {
    console.error("Error assembling purchase challan print data:", error);
    throw new Error("Failed to prepare challan data for printing.");
  }
}
