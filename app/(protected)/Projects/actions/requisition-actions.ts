// Projects/actions/requisition-actions.ts
"use server";

import {
  fetchPaginatedData,
  fetchItemById,
  createItem,
  updateItem,
  apiFetch,
} from "./server-fetch";
import {
  BudgetRequisition,
  BudgetRequisitionCreatePayload,
  BudgetRequisitionUpdatePayload,
  PaginatedResponse,
} from "../types/requisition-types";
import { revalidatePath } from "next/cache";

// FIXED: Use the correct endpoint - requisitions are under projects/
const REQUISITIONS_ENDPOINT = "projects/requisitions/";

function ensureTrailingSlash(url: string): string {
  return url.endsWith("/") ? url : `${url}/`;
}

// ============================================
// Requisition CRUD Operations
// ============================================

export async function getRequisitions(
  params?: URLSearchParams,
): Promise<PaginatedResponse<BudgetRequisition>> {
  return fetchPaginatedData<BudgetRequisition>(REQUISITIONS_ENDPOINT, params);
}

export async function getRequisitionById(
  id: number,
): Promise<BudgetRequisition> {
  return fetchItemById<BudgetRequisition>(REQUISITIONS_ENDPOINT, id);
}

export async function createRequisition(
  payload: BudgetRequisitionCreatePayload,
): Promise<BudgetRequisition> {
  return createItem(
    REQUISITIONS_ENDPOINT,
    payload,
    "/Projects/requisitions",
  );
}

export async function updateRequisition(
  id: number,
  payload: BudgetRequisitionUpdatePayload,
): Promise<BudgetRequisition> {
  return updateItem(
    REQUISITIONS_ENDPOINT,
    id,
    payload,
    "/Projects/requisitions",
  );
}

// ============================================
// Requisition Actions (Approve, Reject, Disburse)
// ============================================

export async function approveRequisition(
  id: number,
): Promise<BudgetRequisition> {
  const formattedEndpoint = ensureTrailingSlash(REQUISITIONS_ENDPOINT);
  const response = await apiFetch(`${formattedEndpoint}${id}/approve/`, {
    method: "POST",
  });
  revalidatePath("/Projects/requisitions");
  revalidatePath(`/Projects/requisitions/${id}`);
  return response.json();
}

export async function rejectRequisition(
  id: number,
  reason?: string,
): Promise<BudgetRequisition> {
  const formattedEndpoint = ensureTrailingSlash(REQUISITIONS_ENDPOINT);
  const response = await apiFetch(`${formattedEndpoint}${id}/reject/`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
  revalidatePath("/Projects/requisitions");
  revalidatePath(`/Projects/requisitions/${id}`);
  return response.json();
}

export async function disburseRequisition(
  id: number,
): Promise<BudgetRequisition> {
  const formattedEndpoint = ensureTrailingSlash(REQUISITIONS_ENDPOINT);
  const response = await apiFetch(`${formattedEndpoint}${id}/disburse/`, {
    method: "POST",
  });
  revalidatePath("/Projects/requisitions");
  revalidatePath(`/Projects/requisitions/${id}`);
  return response.json();
}
