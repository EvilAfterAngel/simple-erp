// Projects/actions/entry-actions.ts
"use server";

import {
  fetchPaginatedData,
  fetchItemById,
  createItem,
  apiFetch,
} from "./server-fetch";
import {
  ProjectEntry,
  ProjectEntryCreatePayload,
  PaginatedResponse,
} from "../types/entry-types";
import { revalidatePath } from "next/cache";

// FIXED: Use the correct endpoint - entries are under projects/
const ENTRIES_ENDPOINT = "projects/entries/";

function ensureTrailingSlash(url: string): string {
  return url.endsWith("/") ? url : `${url}/`;
}

// ============================================
// Entry CRUD Operations
// ============================================

export async function getEntries(
  params?: URLSearchParams,
): Promise<PaginatedResponse<ProjectEntry>> {
  return fetchPaginatedData<ProjectEntry>(ENTRIES_ENDPOINT, params);
}

export async function getEntryById(id: number): Promise<ProjectEntry> {
  return fetchItemById<ProjectEntry>(ENTRIES_ENDPOINT, id);
}

export async function createEntry(
  payload: ProjectEntryCreatePayload,
): Promise<ProjectEntry> {
  return createItem(ENTRIES_ENDPOINT, payload, "/Projects/entries");
}

// ============================================
// Entry Actions (Delete/Restore if needed)
// ============================================

export async function deleteEntry(id: number): Promise<void> {
  const formattedEndpoint = ensureTrailingSlash(ENTRIES_ENDPOINT);
  await apiFetch(`${formattedEndpoint}${id}/`, { method: "DELETE" });
  revalidatePath("/Projects/entries");
}
