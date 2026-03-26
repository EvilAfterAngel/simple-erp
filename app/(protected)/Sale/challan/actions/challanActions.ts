// app/(protected)/Sale/challan/actions/challanActions.ts
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { API_BASE_URL } from "@/config/defaults";
import { getValidAccessToken } from "@/lib/auth";
import * as T from "../types/challanTypes";
import { getBranchById } from "@/app/(protected)/Settings/branch/actions/Branchactions";

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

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
  if (!(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");

  const cleanEndpoint = endpoint.startsWith("/") ? endpoint.slice(1) : endpoint;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  const response = await fetch(url, { ...options, headers, cache: "no-store" });
  if (!response.ok) return handleApiError(response);
  if (response.status === 204) return response;
  return response;
}

async function fetchPaginatedData<T>(
  endpoint: string,
  params?: URLSearchParams,
): Promise<PaginatedResponse<T>> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ""}`);
  return response.json();
}

async function fetchAllData<T>(
  endpoint: string,
  params?: URLSearchParams,
): Promise<T[]> {
  const response = await apiFetch(`${endpoint}?${params?.toString() || ""}`);
  const data = await response.json();
  if (data && "results" in data) return data.results as T[];
  return data as T[];
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
}

// Update schemas to match backend
const updateChallanSchema = z
  .object({
    status: z
      .enum([
        "in_progress",
        "delivered",
        "booking",
        "returned",
        "exchanged",
        "cancelled",
      ])
      .optional(),
    delivery_date: z
      .string()
      .datetime({ message: "Invalid datetime string." })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

const updateChallanItemSchema = z
  .object({
    status: z
      .enum([
        "BOOKED",
        "PREPARED",
        "IN_TRANSIT",
        "DELIVERED",
        "PENDING_TRANSFER",
        "BACKORDERED",
      ])
      .optional(),
    notes: z.string().optional(),
    quantity: z
      .number()
      .positive("Quantity must be a positive number.")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

const createChallanItemSchema = z
  .object({
    challan: z.number(),
    invoice_item: z.number(),
    quantity: z
      .number()
      .positive({ message: "Quantity must be greater than 0." }),
    status: z
      .enum([
        "BOOKED",
        "PREPARED",
        "IN_TRANSIT",
        "DELIVERED",
        "PENDING_TRANSFER",
        "BACKORDERED",
      ])
      .optional(),
    notes: z.string().optional(),
  })
  .strip();

const challansEndpoint = "pos/challans/";
const challanItemsEndpoint = "pos/challan-items/";

export const getChallans = async (
  queryParams?: T.ChallanListQueryParams,
): Promise<PaginatedResponse<T.Challan>> => {
  const params = new URLSearchParams();
  if (queryParams) {
    Object.entries(queryParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, String(value));
      }
    });
  }
  return fetchPaginatedData<T.Challan>(challansEndpoint, params);
};

export const getChallanById = async (id: number): Promise<T.Challan> => {
  return fetchItemById<T.Challan>(challansEndpoint, id);
};

export const updateChallan = async (
  id: number,
  data: T.UpdateChallanPayload,
): Promise<T.Challan> => {
  const validatedData = updateChallanSchema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(challansEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, {
    method: "PATCH",
    body: JSON.stringify(validatedData),
  });

  revalidatePath("/Sale/challan");
  revalidatePath(`/Sale/challan/${id}`);

  return response.json();
};

export const deleteChallan = async (id: number): Promise<void> => {
  const formattedEndpoint = ensureTrailingSlash(challansEndpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: "DELETE" });
  revalidatePath("/Sale/challan");
};

export const createChallanItem = async (data: {
  challan: number;
  invoice_item: number;
  quantity: number;
  status?: T.ChallanItemStatus;
  notes?: string;
}): Promise<T.ChallanItem> => {
  const validatedData = createChallanItemSchema.parse(data);
  const response = await apiFetch(challanItemsEndpoint, {
    method: "POST",
    body: JSON.stringify(validatedData),
  });

  revalidatePath(`/Sale/challan/${validatedData.challan}`);

  return response.json();
};

export const updateChallanItem = async (
  id: number,
  data: T.UpdateChallanItemPayload,
): Promise<T.ChallanItem> => {
  const itemToUpdate = await fetchItemById<T.ChallanItem>(
    challanItemsEndpoint,
    id,
  );

  const validatedData = updateChallanItemSchema.parse(data);
  const formattedEndpoint = ensureTrailingSlash(challanItemsEndpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`, {
    method: "PATCH",
    body: JSON.stringify(validatedData),
  });

  revalidatePath(`/Sale/challan/${itemToUpdate.challan}`);

  return response.json();
};

export const getChallanItemsByChallan = async (
  challanId: number,
): Promise<T.ChallanItem[]> => {
  const params = new URLSearchParams({
    challan: challanId.toString(),
    page_size: "1000",
  });
  const response = await fetchPaginatedData<T.ChallanItem>(
    challanItemsEndpoint,
    params,
  );
  return response.results;
};

export const getChallanItems = async (
  queryParams?: T.ChallanItemListQueryParams,
): Promise<T.ChallanItem[]> => {
  const params = new URLSearchParams();
  if (queryParams) {
    Object.entries(queryParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, String(value));
      }
    });
  }
  const response = await fetchPaginatedData<T.ChallanItem>(
    challanItemsEndpoint,
    params,
  );
  return response.results;
};

export const getHydratedChallanForPrint = async (
  id: number,
): Promise<T.HydratedChallanForPrint> => {
  try {
    const challan = await getChallanById(id);
    const [items, branchDetails] = await Promise.all([
      getChallanItemsByChallan(challan.id),
      challan.branch
        ? getBranchById(challan.branch as number)
        : Promise.resolve(null),
    ]);

    return {
      ...challan,
      items: items,
      branch: branchDetails,
    };
  } catch (error) {
    console.error(`Failed to fetch hydrated data for challan ID ${id}:`, error);
    throw new Error(
      `Failed to load necessary data for printing: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};

// Optional: Add soft delete for challan items if needed
export const deleteChallanItem = async (id: number): Promise<void> => {
  const item = await fetchItemById<T.ChallanItem>(challanItemsEndpoint, id);
  const formattedEndpoint = ensureTrailingSlash(challanItemsEndpoint);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: "DELETE" });
  revalidatePath(`/Sale/challan/${item.challan}`);
};
