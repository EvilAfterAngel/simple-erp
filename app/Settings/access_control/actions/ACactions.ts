// app\Settings\access_control\actions\ACactions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import {
    UIAccessRule,
    UIAccessRuleCreate,
    UIAccessRuleUpdate,
    UIAccessRuleListResponse,
    uiAccessRuleApiSchema,
    paginatedUIAccessRuleSchema,
    Group,
    Department,
} from '../types/ACTypes';

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

// --- Zod Schemas for Validation ---
const uiAccessRulePayloadSchema = z.object({
  name: z.string().min(1, "Rule name is required"),
  group: z.number().min(1, "Group is required"),
  department: z.number().nullable().optional(),
  route_pattern: z.array(z.string()).min(1, "At least one route pattern is required"),
  can_create: z.boolean().default(false),
  can_edit: z.boolean().default(false),
  can_delete: z.boolean().default(false),
});

const uiAccessRuleUpdateSchema = uiAccessRulePayloadSchema.partial();

// --- API Fetching Logic ---

async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    let errorData;

    try {
        errorData = await response.json();

        if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
            errorMessage = Object.entries(errorData)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                .join('; ');
        } else {
            errorMessage = errorData?.detail || JSON.stringify(errorData);
        }
    } catch (e) {
        errorData = `Failed to parse error response: ${e}`;
    }

    console.error("API Error:", {
        url: response.url,
        status: response.status,
        statusText: response.statusText,
        errorMessage,
        errorData
    });

    throw new Error(errorMessage);
}

async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();

    if (!accessToken) {
        throw new Error("Authentication failed: No access token.");
    }

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);

    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const url = urlOrEndpoint.startsWith('http')
        ? urlOrEndpoint
        : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint.slice(1) : urlOrEndpoint}`;

    const response = await fetch(url, {
        ...options,
        headers,
        cache: 'no-store' // Disable caching
    });

    if (!response.ok) {
        return handleApiError(response);
    }

    return response.status === 204 ? response : response;
}

// --- Generic Data Fetchers ---

async function fetchPaginatedData(endpoint: string, params?: URLSearchParams): Promise<UIAccessRule[]> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    const jsonData = await response.json();
    const parsedData = paginatedUIAccessRuleSchema.parse(jsonData);
    return parsedData.results;
}

export const fetchAllPaginatedData = async (
    baseUrl: string,
    initialParams?: URLSearchParams
): Promise<UIAccessRule[]> => {
    let allResults: UIAccessRule[] = [];
    let nextUrl: string | null = baseUrl + (initialParams ? `?${initialParams.toString()}` : '');

    while (nextUrl) {
        try {
            const response = await apiFetch(nextUrl);

            const jsonData = await response.json();
            const data = paginatedUIAccessRuleSchema.parse(jsonData);

            if (!Array.isArray(data.results)) {
                console.warn("Unexpected API response format: 'results' is not an array. Full response:", data);
                throw new Error("Unexpected API response format: 'results' is not an array.");
            }

            allResults = allResults.concat(data.results);
            nextUrl = data.next;
        } catch (error) {
            console.error("Error fetching paginated data:", error);
            throw error;
        }
    }

    return allResults;
};

async function fetchItemById<T>(endpoint: string, id: number, schema: z.ZodType<T>): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    const jsonData = await response.json();
    return schema.parse(jsonData);
}

async function createItem<Payload, Response>(endpoint: string, data: Payload, schema: z.ZodType<Payload>, responseSchema: z.ZodType<Response>): Promise<Response> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(validatedData) });
    const jsonData = await response.json();
    return responseSchema.parse(jsonData);
}

async function updateItem<Payload, Response>(endpoint: string, id: number, data: Payload, schema: z.ZodType<Payload>, responseSchema: z.ZodType<Response>): Promise<Response> {
    const validatedData = schema.parse(data);
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    const jsonData = await response.json();
    return responseSchema.parse(jsonData);
}

async function deleteItem(endpoint: string, id: number): Promise<void> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
}

// --- Access Control Specific Actions ---
const UI_RULES_ENDPOINT = 'ui/ui-rules/';
const GROUPS_ENDPOINT = 'roles/'; // Using your roles endpoint for groups
const DEPARTMENTS_ENDPOINT = 'department/departments/'; // Using your department endpoint
const ACCESS_CONTROL_REVALIDATION_PATHS = ['/settings/access-control', '/settings'];

export type UIAccessRulePayload = z.infer<typeof uiAccessRulePayloadSchema>;
export type UIAccessRuleUpdatePayload = z.infer<typeof uiAccessRuleUpdateSchema>;

// Zod schemas for groups and departments based on your existing APIs
const groupSchema = z.object({
    id: z.number(),
    name: z.string(),
});

const departmentSchema = z.object({
    id: z.number(),
    department_name: z.string(),
});

const paginatedGroupsSchema = z.object({
    count: z.number(),
    next: z.string().nullable(),
    previous: z.string().nullable(),
    results: z.array(groupSchema),
});

const paginatedDepartmentsSchema = z.object({
    count: z.number(),
    next: z.string().nullable(),
    previous: z.string().nullable(),
    results: z.array(departmentSchema),
});

// Fetch groups and departments for dropdowns
export const getGroups = async (): Promise<Group[]> => {
    try {
        const response = await apiFetch(GROUPS_ENDPOINT);
        const jsonData = await response.json();
        const parsedData = paginatedGroupsSchema.parse(jsonData);
        return parsedData.results;
    } catch (error) {
        console.error("getGroups - Error:", error);
        throw error;
    }
};

export const getDepartments = async (): Promise<Department[]> => {
    try {
        const response = await apiFetch(DEPARTMENTS_ENDPOINT);
        const jsonData = await response.json();
        const parsedData = paginatedDepartmentsSchema.parse(jsonData);
        return parsedData.results;
    } catch (error) {
        console.error("getDepartments - Error:", error);
        throw error;
    }
};

export const getUIAccessRules = async (queryParams?: { 
    group?: number; 
    department?: number; 
    search?: string;
    page?: number;
    page_size?: number;
    ordering?: string;
}): Promise<{ results: UIAccessRule[]; count: number }> => {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                params.append(key, String(value));
            }
        });
    }
    try {
        const response = await apiFetch(`${UI_RULES_ENDPOINT}?${params.toString()}`);
        const jsonData = await response.json();
        const parsedData = paginatedUIAccessRuleSchema.parse(jsonData);
        return { results: parsedData.results, count: parsedData.count };
    } catch (error) {
        console.error("getUIAccessRules - Error:", error);
        throw error;
    }
};

export const getAllUIAccessRules = async (filters?: { group?: number; department?: number }): Promise<UIAccessRule[]> => {
    const params = new URLSearchParams();
    if (filters?.group) params.append('group', filters.group.toString());
    if (filters?.department) params.append('department', filters.department.toString());
    
    return fetchAllPaginatedData(UI_RULES_ENDPOINT, params);
};

export const getUIAccessRuleById = async (id: number) => {
    try {
        return await fetchItemById<UIAccessRule>(UI_RULES_ENDPOINT, id, uiAccessRuleApiSchema);
    } catch (error) {
        console.error(`Error fetching UI access rule ${id}:`, error);
        throw new Error(`Failed to fetch UI access rule: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const createUIAccessRule = async (data: UIAccessRulePayload) => {
    const result = await createItem(UI_RULES_ENDPOINT, data, uiAccessRulePayloadSchema, uiAccessRuleApiSchema);
    ACCESS_CONTROL_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    return result;
};

export const updateUIAccessRule = async (id: number, data: UIAccessRuleUpdatePayload) => {
    const result = await updateItem(UI_RULES_ENDPOINT, id, data, uiAccessRuleUpdateSchema, uiAccessRuleApiSchema);
    ACCESS_CONTROL_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
    revalidatePath(`/settings/access-control/${id}`);
    return result;
};

export const deleteUIAccessRule = async (id: number) => {
    await deleteItem(UI_RULES_ENDPOINT, id);
    ACCESS_CONTROL_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
};

// Specialized functions for permission checking
export const getUserUIAccessRules = async (userId?: number): Promise<UIAccessRule[]> => {
    // This would typically call a different endpoint that returns rules for a specific user
    // For now, we'll return all rules and let the frontend filter based on user context
    try {
        return await getAllUIAccessRules();
    } catch (error) {
        console.error("Error fetching user UI access rules:", error);
        throw new Error(`Failed to fetch user permissions: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

// Bulk operations
export const bulkDeleteUIAccessRules = async (ids: number[]): Promise<void> => {
    try {
        await Promise.all(ids.map(id => deleteUIAccessRule(id)));
    } catch (error) {
        console.error("Error in bulk delete:", error);
        throw new Error(`Failed to delete rules: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

// Get user permissions endpoint for frontend
export const getMyUIPermissions = async (): Promise<{
    is_superuser: boolean;
    rules: Array<{
        route_pattern: string;
        can_create: boolean;
        can_edit: boolean;
        can_delete: boolean;
    }>;
}> => {
    try {
        const response = await apiFetch(`${UI_RULES_ENDPOINT}my-ui-permissions/`);
        const jsonData = await response.json();
        return jsonData;
    } catch (error) {
        console.error("getMyUIPermissions - Error:", error);
        throw new Error(`Failed to fetch user permissions: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};