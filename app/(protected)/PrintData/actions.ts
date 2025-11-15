// app/(protected)/PrintData/actions.ts
'use server';
import { API_BASE_URL } from '@/config/defaults';
import { API_MEDIA_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from './types';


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
        // If JSON parsing fails, use the initial error message
        throw new Error(errorMessage);
    }
    throw new Error(errorMessage); // Ensure an error is always thrown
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

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<T.PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}

const BRANCH_API_ENDPOINT = 'branch/branches/';
const PREF_ENDPOINT = 'organization/organizations/preferences/';

export const getBranches = async (p?: URLSearchParams) => fetchPaginatedData<T.Branch>(BRANCH_API_ENDPOINT, p);

export const getAllBranches = async (): Promise<T.Branch[]> => {
    try {
        const response = await apiFetch(BRANCH_API_ENDPOINT);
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

export const getBranchById = async (id: number) => fetchItemById<T.Branch>(BRANCH_API_ENDPOINT, id);


export const getActiveOrganization = async (): Promise<T.OrganizationDetails | null> => {
    try {
        const response = await apiFetch(`${PREF_ENDPOINT}get-active/`);
        const data = await response.json();
        // Extract and return the nested 'organization' object
        return data.organization as T.OrganizationDetails || null;
    } catch (error) {
        console.warn("Could not fetch active organization:", (error as Error).message);
        return null;
    }
};

export async function fetchCompanyInformation(): Promise<T.OrganizationDetails | null> {
    return await getActiveOrganization();
}

export const fetchLogoData = async (): Promise<T.LogoData | null> => {
  try {
    const orgData = await getActiveOrganization();

    if (!orgData) {
      console.warn("No active organization found, cannot fetch logo data.");
      return null;
    }

    let logoUrl: string | null = null;
    if (orgData.logo) {
        if (orgData.logo.startsWith('http://') || orgData.logo.startsWith('https://')) {
            logoUrl = orgData.logo;
        } else {
            const mediaBase = API_MEDIA_URL.endsWith('/') ? API_MEDIA_URL : `${API_MEDIA_URL}/`;
            logoUrl = `${mediaBase}${orgData.logo}`;
        }
    }

    return {
      logoUrl: logoUrl,
      companyName: orgData.name,
    };
  } catch (error: any) {
    console.error("Error fetching organization logo data:", error);
    return null;
  }
};