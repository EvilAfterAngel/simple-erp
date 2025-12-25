// app/(protected)/Settings/activities/actions/activityActions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/activityTypes';

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

const ensureTrailingSlash = (url: string) => url.endsWith('/') ? url : `${url}/`;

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
    throw new Error(errorMessage);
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
    const urlParams = params ? `?${params.toString()}` : '';
    const response = await apiFetch(`${endpoint}${urlParams}`);
    return response.json();
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    return response.json();
}

// API Endpoints
const ACTIVITIES_API_ENDPOINT = 'activities/';
const ACTIVITIES_PAGE_PATH = '/settings/activities';

// Main functions
export const getActivities = async (params?: URLSearchParams): Promise<PaginatedResponse<T.UserActivity>> => {
    return fetchPaginatedData<T.UserActivity>(ACTIVITIES_API_ENDPOINT, params);
};

// Get activities with filters
export const getFilteredActivities = async (filters: T.ActivityFilters): Promise<PaginatedResponse<T.UserActivity>> => {
    const params = new URLSearchParams();
    
    if (filters.search) params.append('search', filters.search);
    if (filters.user_id) params.append('user_id', filters.user_id.toString());
    if (filters.activity_type) params.append('activity_type', filters.activity_type);
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);
    if (filters.ordering) params.append('ordering', filters.ordering);
    
    return getActivities(params);
};

// Get single activity by ID
export const getActivityById = async (id: number): Promise<T.UserActivity> => {
    return fetchItemById<T.UserActivity>(ACTIVITIES_API_ENDPOINT, id);
};

// Get all activities (with pagination handling - be careful with large datasets)
export const getAllActivities = async (limit: number = 1000): Promise<T.UserActivity[]> => {
    try {
        const params = new URLSearchParams({ limit: limit.toString() });
        const response = await apiFetch(`${ACTIVITIES_API_ENDPOINT}?${params.toString()}`);
        const jsonData = await response.json();
        
        // Handle different response formats
        if (Array.isArray(jsonData)) {
            return jsonData;
        } else if (jsonData.results && Array.isArray(jsonData.results)) {
            return jsonData.results;
        } else {
            console.warn('Unexpected activities response format:', jsonData);
            return [];
        }
    } catch (error) {
        console.error('Error fetching all activities:', error);
        return [];
    }
};

// Get activities by user
export const getActivitiesByUser = async (userId: number, params?: URLSearchParams): Promise<PaginatedResponse<T.UserActivity>> => {
    const searchParams = params || new URLSearchParams();
    searchParams.append('user_id', userId.toString());
    return getActivities(searchParams);
};

// Get recent activities (last N days)
export const getRecentActivities = async (days: number = 7): Promise<T.UserActivity[]> => {
    try {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        
        const params = new URLSearchParams({
            start_date: startDate.toISOString().split('T')[0],
            end_date: endDate.toISOString().split('T')[0],
            ordering: '-timestamp',
            limit: '100'
        });
        
        const response = await apiFetch(`${ACTIVITIES_API_ENDPOINT}?${params.toString()}`);
        const jsonData = await response.json();
        
        if (jsonData.results && Array.isArray(jsonData.results)) {
            return jsonData.results;
        }
        return [];
    } catch (error) {
        console.error('Error fetching recent activities:', error);
        return [];
    }
};

// Get activity statistics
export const getActivityStats = async (): Promise<T.ActivityStats> => {
    try {
        const today = new Date().toISOString().split('T')[0];
        
        const [allActivities, todayActivities] = await Promise.all([
            getActivities(new URLSearchParams({ limit: '1' })),
            getActivities(new URLSearchParams({ start_date: today, limit: '1000' }))
        ]);
        
        // Get unique users from today's activities
        const userSet = new Set();
        todayActivities.results.forEach(activity => {
            userSet.add(activity.user);
        });
        
        // Find most active user from recent activities
        const userCount: Record<string, number> = {};
        todayActivities.results.forEach(activity => {
            userCount[activity.user] = (userCount[activity.user] || 0) + 1;
        });
        
        let mostActiveUser = 'None';
        let maxActivities = 0;
        Object.entries(userCount).forEach(([user, count]) => {
            if (count > maxActivities) {
                maxActivities = count;
                mostActiveUser = user;
            }
        });
        
        return {
            total_activities: allActivities.count,
            today_activities: todayActivities.results.length,
            unique_users: userSet.size,
            most_active_user: mostActiveUser
        };
    } catch (error) {
        console.error('Error fetching activity stats:', error);
        return {
            total_activities: 0,
            today_activities: 0,
            unique_users: 0,
            most_active_user: 'None'
        };
    }
};

// Clear/delete activities (if your API supports it)
export const clearActivities = async (daysOlderThan?: number): Promise<void> => {
    try {
        let endpoint = `${ACTIVITIES_API_ENDPOINT}clear/`;
        if (daysOlderThan) {
            endpoint += `?days=${daysOlderThan}`;
        }
        
        const response = await apiFetch(endpoint, { method: 'DELETE' });
        if (response.ok) {
            revalidatePath(ACTIVITIES_PAGE_PATH);
        }
    } catch (error) {
        console.error('Error clearing activities:', error);
        throw error;
    }
};

// Export activities
export const exportActivities = async (
    format: T.ActivityExportOptions['format'] = 'csv',
    filters?: T.ActivityFilters
): Promise<Blob> => {
    try {
        const params = new URLSearchParams();
        
        if (filters) {
            if (filters.search) params.append('search', filters.search);
            if (filters.user_id) params.append('user_id', filters.user_id.toString());
            if (filters.activity_type) params.append('activity_type', filters.activity_type);
            if (filters.start_date) params.append('start_date', filters.start_date);
            if (filters.end_date) params.append('end_date', filters.end_date);
        }
        
        params.append('export', format);
        
        const response = await apiFetch(`${ACTIVITIES_API_ENDPOINT}export/?${params.toString()}`);
        return response.blob();
    } catch (error) {
        console.error('Error exporting activities:', error);
        throw new Error('Failed to export activities');
    }
};