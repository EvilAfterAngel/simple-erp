// app/pos/branch/actions/Branchactions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/branchtypes';
import { branchSchema } from '../types/branchtypes';

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

const ensureTrailingSlash = (url: string) => url.endsWith('/') ? url : `${url.endsWith('/') ? "" : "/"}`;

async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    try {
        const errorData = await response.json();
        if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
            errorMessage = Object.entries(errorData)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                .join('; ');
        } else {
            errorMessage = errorData?.detail || JSON.stringify(errorData);
        }
    } catch (e) {
        throw new Error(errorMessage);
    }
    throw new Error("handleApiError reached an unexpected state.");
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);

    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    const url = `${API_BASE_URL}${cleanEndpoint}`;

    const response = await fetch(url, {
        ...options,
        headers,
        cache: 'no-store',
    });

    if (!response.ok) return handleApiError(response);
    if (response.status === 204) return response;
    return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

// Remove the old fetchAllData function since we're replacing it with the new implementation
// async function fetchAllData<T>(endpoint:string, params?: URLSearchParams): Promise<T[]> {
//     const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
//     const data = await response.json();
//     if (data && 'results' in data) return data.results as T[];
//     return data as T[];
// }

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}

async function createItem<Payload, Response>(endpoint: string, data: Payload, schema: z.ZodType<Payload>, path: string): Promise<Response> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    return response.json();
}

async function updateItem<Payload, Response>(endpoint: string, id: number, data: Payload, schema: z.ZodType<Payload>, path: string): Promise<Response> {
    const validatedData = schema.parse(data);
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    revalidatePath(`${path}/${id}`);
    return response.json();
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
    revalidatePath(path);
}

// This is a good type definition based on the schema
export type BranchFormData = z.infer<typeof branchSchema>;

const BRANCH_API_ENDPOINT = 'branch/branches/';
const BRANCH_PAGE_PATH = '/inventory/branches';

export const getBranches = async (p?: URLSearchParams) => fetchPaginatedData<T.Branch>(BRANCH_API_ENDPOINT, p);

// Updated getAllBranches function with proper error handling and array safety
export const getAllBranches = async (): Promise<T.Branch[]> => {
    try {
        // --- MODIFICATION HERE: Add a high limit to ensure all results are fetched in one go ---
        const params = new URLSearchParams({ limit: '1000', is_active: 'true' });
        const response = await apiFetch(`${BRANCH_API_ENDPOINT}?${params.toString()}`);
        const jsonData = await response.json();
        
        // Handle different possible response formats
        if (Array.isArray(jsonData)) {
            // If it's directly an array, return it
            return jsonData;
        } else if (jsonData.results && Array.isArray(jsonData.results)) {
            // If it's a paginated response with results array
            return jsonData.results;
        } else {
            console.warn('Unexpected branches response format:', jsonData);
            return [];
        }
    } catch (error) {
        console.error('Error fetching branches:', error);
        return [];
    }
};

export const createBranch = async (data: BranchFormData): Promise<T.Branch> =>
  createItem<BranchFormData, T.Branch>(BRANCH_API_ENDPOINT, data, branchSchema, BRANCH_PAGE_PATH);

export const updateBranch = async (
    id: number,
    data: Partial<BranchFormData>
): Promise<T.Branch> =>
    updateItem<Partial<BranchFormData>, T.Branch>(BRANCH_API_ENDPOINT, id, data, branchSchema.partial(), BRANCH_PAGE_PATH);

export const deleteBranch = async (id: number) => deleteItem(BRANCH_API_ENDPOINT, id, BRANCH_PAGE_PATH);

export const getBranchById = async (id: number) => fetchItemById<T.Branch>(BRANCH_API_ENDPOINT, id);