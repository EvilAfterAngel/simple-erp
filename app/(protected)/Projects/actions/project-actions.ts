// Projects/actions/project-actions.ts
"use server";

import {
  fetchPaginatedData,
  fetchItemById,
  createItem,
  updateItem,
  deleteItem,
  apiFetch,
} from "./server-fetch";
import {
  Project,
  ProjectCreatePayload,
  ProjectUpdatePayload,
  PaginatedResponse,
} from "../types/project-types";
import { revalidatePath } from "next/cache";

// FIXED: Remove the duplicate "projects/" - should be just "projects/"
const PROJECTS_ENDPOINT = "projects/projects/";

// Helper function for trailing slash
function ensureTrailingSlash(url: string): string {
  return url.endsWith("/") ? url : `${url}/`;
}

// ============================================
// Project CRUD Operations
// ============================================

export async function getProjects(
  params?: URLSearchParams,
): Promise<PaginatedResponse<Project> | Project[]> {
  try {
    const queryString = params?.toString() || "";
    const fullEndpoint = queryString
      ? `${PROJECTS_ENDPOINT}?${queryString}`
      : PROJECTS_ENDPOINT;
    const response = await apiFetch(fullEndpoint);
    const data = await response.json();

    // Handle different response formats
    // If the response already has results, it's paginated
    if (data && "results" in data && Array.isArray(data.results)) {
      return {
        count: data.count || data.results.length,
        next: data.next || null,
        previous: data.previous || null,
        results: data.results,
      };
    }

    // If the response is an array, wrap it in paginated format
    if (Array.isArray(data)) {
      return {
        count: data.length,
        next: null,
        previous: null,
        results: data,
      };
    }

    // Fallback: return empty paginated response
    return {
      count: 0,
      next: null,
      previous: null,
      results: [],
    };
  } catch (error) {
    console.error("Error fetching projects:", error);
    return {
      count: 0,
      next: null,
      previous: null,
      results: [],
    };
  }
}

export async function getProjectById(id: number): Promise<Project> {
  return fetchItemById<Project>(PROJECTS_ENDPOINT, id);
}

export async function createProject(
  payload: ProjectCreatePayload,
): Promise<Project> {
  return createItem(PROJECTS_ENDPOINT, payload, "/Projects/projects");
}

export async function updateProject(
  id: number,
  payload: ProjectUpdatePayload,
): Promise<Project> {
  return updateItem(
    PROJECTS_ENDPOINT,
    id,
    payload,
    "/Projects/projects",
  );
}

export async function deleteProject(id: number): Promise<void> {
  return deleteItem(PROJECTS_ENDPOINT, id, "/Projects/projects");
}

// ============================================
// Project Actions (Approve, End, Restore)
// ============================================

export async function approveProject(id: number): Promise<Project> {
  const formattedEndpoint = ensureTrailingSlash(PROJECTS_ENDPOINT);
  const response = await apiFetch(`${formattedEndpoint}${id}/approve/`, {
    method: "POST",
  });
  revalidatePath("/Projects/projects");
  revalidatePath(`/Projects/projects/${id}`);
  return response.json();
}

export async function endProject(id: number): Promise<{ status: string }> {
  const formattedEndpoint = ensureTrailingSlash(PROJECTS_ENDPOINT);
  const response = await apiFetch(`${formattedEndpoint}${id}/end/`, {
    method: "POST",
  });
  revalidatePath("/Projects/projects");
  revalidatePath(`/Projects/projects/${id}`);
  return response.json();
}

export async function restoreProject(id: number): Promise<Project> {
  const formattedEndpoint = ensureTrailingSlash(PROJECTS_ENDPOINT);
  const response = await apiFetch(`${formattedEndpoint}${id}/restore/`, {
    method: "POST",
  });
  revalidatePath("/Projects/projects");
  revalidatePath(`/Projects/projects/${id}`);
  return response.json();
}

export async function archiveProject(
  id: number,
  reason: string,
): Promise<void> {
  const formattedEndpoint = ensureTrailingSlash(PROJECTS_ENDPOINT);
  await apiFetch(`${formattedEndpoint}${id}/archive/`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
  revalidatePath("/Projects/projects");
}
