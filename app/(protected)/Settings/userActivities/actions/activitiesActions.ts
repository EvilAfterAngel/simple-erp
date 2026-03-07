'use server';

import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/activitiesTypes';

// --- Generic API Handling ---

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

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
        // Fallback if the response is not JSON
    }
    // CRITICAL FIX: Ensure the error is thrown so the client's catch block works
    throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    headers.set('Content-Type', 'application/json');
    
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    const url = `${API_BASE_URL}${cleanEndpoint}`;

    const response = await fetch(url, {
        ...options,
        headers,
        cache: 'no-store',
    });

    if (!response.ok) {
        // Calls the function that throws the error
        await handleApiError(response);
    }
    
    return response;
}

// FIX 1: Changed signature to accept a plain object (serializable)
async function fetchPaginatedData<T>(
    endpoint: string, 
    queryParams?: { [key: string]: string | number }
): Promise<T.PaginatedResponse<T>> {
    
    // FIX 2: Construct URLSearchParams internally using the plain object
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                params.append(key, String(value));
            }
        });
    }

    const fullEndpoint = params.toString() ? `${endpoint}?${params.toString()}` : endpoint;
    const response = await apiFetch(fullEndpoint);
    
    // If apiFetch was successful, parse the JSON
    return response.json();
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}


// --- User Activity Specific Actions ---

const ACTIVITY_API_ENDPOINT = 'activities/';

/**
 * Fetches a paginated list of user activities.
 * @param queryParams - Plain object for pagination, filtering, and sorting 
 * @returns A promise that resolves to the paginated response of user activities.
 */
// FIX 3: Update signature to match fetchPaginatedData
export const getActivities = async (
    queryParams?: { [key: string]: string | number }
): Promise<T.PaginatedResponse<T.UserActivity>> => 
    fetchPaginatedData<T.UserActivity>(ACTIVITY_API_ENDPOINT, queryParams);

/**
 * Fetches a single user activity by its ID.
 * @param id The numeric ID of the user activity.
 * @returns A promise that resolves to the user activity object.
 */
export const getActivityById = async (id: number): Promise<T.UserActivity> => 
    fetchItemById<T.UserActivity>(ACTIVITY_API_ENDPOINT, id);

export const getActivitiesByUser = async (
    userId: string,
    queryParams?: { [key: string]: string | number }
): Promise<T.PaginatedResponse<T.UserActivity>> => {
    const params = { ...queryParams, user: userId };
    return fetchPaginatedData<T.UserActivity>(ACTIVITY_API_ENDPOINT, params);
};