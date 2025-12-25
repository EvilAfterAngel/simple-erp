// app/(protected)/Settings/locations/actions/locationActions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/locationsTypes';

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
const LOCATIONS_API_ENDPOINT = 'locations/';
const LOCATIONS_PAGE_PATH = '/settings/locations';

// Main functions
export const getLocations = async (params?: URLSearchParams): Promise<PaginatedResponse<T.UserLocation>> => {
    return fetchPaginatedData<T.UserLocation>(LOCATIONS_API_ENDPOINT, params);
};

// Get locations with filters
export const getFilteredLocations = async (filters: T.LocationFilters): Promise<PaginatedResponse<T.UserLocation>> => {
    const params = new URLSearchParams();
    
    if (filters.search) params.append('search', filters.search);
    if (filters.user_id) params.append('user_id', filters.user_id.toString());
    if (filters.ip) params.append('ip', filters.ip);
    if (filters.city) params.append('city', filters.city);
    if (filters.region) params.append('region', filters.region);
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);
    if (filters.has_coordinates !== undefined) {
        params.append('has_coordinates', filters.has_coordinates.toString());
    }
    if (filters.ordering) params.append('ordering', filters.ordering);
    
    return getLocations(params);
};

// Get single location by ID
export const getLocationById = async (id: number): Promise<T.UserLocation> => {
    return fetchItemById<T.UserLocation>(LOCATIONS_API_ENDPOINT, id);
};

// Get all locations (with pagination handling)
export const getAllLocations = async (limit: number = 1000): Promise<T.UserLocation[]> => {
    try {
        const params = new URLSearchParams({ limit: limit.toString() });
        const response = await apiFetch(`${LOCATIONS_API_ENDPOINT}?${params.toString()}`);
        const jsonData = await response.json();
        
        if (Array.isArray(jsonData)) {
            return jsonData;
        } else if (jsonData.results && Array.isArray(jsonData.results)) {
            return jsonData.results;
        } else {
            console.warn('Unexpected locations response format:', jsonData);
            return [];
        }
    } catch (error) {
        console.error('Error fetching all locations:', error);
        return [];
    }
};

// Get locations by user
export const getLocationsByUser = async (userId: number, params?: URLSearchParams): Promise<PaginatedResponse<T.UserLocation>> => {
    const searchParams = params || new URLSearchParams();
    searchParams.append('user_id', userId.toString());
    return getLocations(searchParams);
};

// Get recent locations (last N days)
export const getRecentLocations = async (days: number = 7, limit: number = 50): Promise<T.UserLocation[]> => {
    try {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        
        const params = new URLSearchParams({
            start_date: startDate.toISOString().split('T')[0],
            end_date: endDate.toISOString().split('T')[0],
            ordering: '-timestamp',
            limit: limit.toString()
        });
        
        const response = await apiFetch(`${LOCATIONS_API_ENDPOINT}?${params.toString()}`);
        const jsonData = await response.json();
        
        if (jsonData.results && Array.isArray(jsonData.results)) {
            return jsonData.results;
        }
        return [];
    } catch (error) {
        console.error('Error fetching recent locations:', error);
        return [];
    }
};

// Get locations with coordinates for map
export const getMapLocations = async (params?: URLSearchParams): Promise<T.LocationPoint[]> => {
    try {
        const searchParams = params || new URLSearchParams();
        searchParams.append('has_coordinates', 'true');
        searchParams.append('ordering', '-timestamp');
        
        const response = await getLocations(searchParams);
        
        // Filter and transform to LocationPoint format
        const locationPoints: T.LocationPoint[] = response.results
            .filter(loc => loc.latitude !== null && loc.longitude !== null)
            .map(loc => ({
                id: loc.id,
                latitude: loc.latitude!,
                longitude: loc.longitude!,
                user_id: loc.user,
                city: loc.city || undefined,
                region: loc.region || undefined,
                timestamp: loc.timestamp,
                ip: loc.ip
            }));
            
        return locationPoints;
    } catch (error) {
        console.error('Error fetching map locations:', error);
        return [];
    }
};

// Get location statistics
export const getLocationStats = async (): Promise<T.LocationStats> => {
    try {
        const today = new Date().toISOString().split('T')[0];
        
        const [allLocations, todayLocations] = await Promise.all([
            getLocations(new URLSearchParams({ limit: '1' })),
            getLocations(new URLSearchParams({ start_date: today, limit: '1000' }))
        ]);
        
        // Get unique values from today's locations
        const userSet = new Set<number>();
        const ipSet = new Set<string>();
        const citySet = new Set<string>();
        let locationsWithCoords = 0;
        
        todayLocations.results.forEach(location => {
            userSet.add(location.user);
            ipSet.add(location.ip);
            if (location.city) citySet.add(location.city);
            if (location.latitude !== null && location.longitude !== null) {
                locationsWithCoords++;
            }
        });
        
        return {
            total_locations: allLocations.count,
            today_locations: todayLocations.results.length,
            unique_users: userSet.size,
            unique_cities: citySet.size,
            unique_ips: ipSet.size,
            locations_with_coords: locationsWithCoords
        };
    } catch (error) {
        console.error('Error fetching location stats:', error);
        return {
            total_locations: 0,
            today_locations: 0,
            unique_users: 0,
            unique_cities: 0,
            unique_ips: 0,
            locations_with_coords: 0
        };
    }
};

// Get IP analysis
export const getIPAnalysis = async (ip?: string): Promise<T.IPAnalysis[]> => {
    try {
        const params = new URLSearchParams({ ordering: '-timestamp' });
        if (ip) {
            params.append('ip', ip);
        }
        
        const response = await getLocations(params);
        
        // Group by IP
        const ipMap = new Map<string, T.IPAnalysis>();
        
        response.results.forEach(location => {
            if (!ipMap.has(location.ip)) {
                ipMap.set(location.ip, {
                    ip: location.ip,
                    total_logins: 0,
                    first_seen: location.timestamp,
                    last_seen: location.timestamp,
                    users: [],
                    city: location.city || undefined,
                    region: location.region || undefined,
                    org: location.org || undefined,
                    is_suspicious: false,
                    risk_level: 'low'
                });
            }
            
            const analysis = ipMap.get(location.ip)!;
            analysis.total_logins++;
            
            // Update first/last seen
            if (new Date(location.timestamp) < new Date(analysis.first_seen)) {
                analysis.first_seen = location.timestamp;
            }
            if (new Date(location.timestamp) > new Date(analysis.last_seen)) {
                analysis.last_seen = location.timestamp;
            }
            
            // Add user if not already in array
            if (!analysis.users.includes(location.user)) {
                analysis.users.push(location.user);
            }
        });
        
        // Calculate risk levels
        Array.from(ipMap.values()).forEach(analysis => {
            if (analysis.users.length > 3 || analysis.total_logins > 20) {
                analysis.risk_level = 'high';
                analysis.is_suspicious = true;
            } else if (analysis.users.length > 1 || analysis.total_logins > 10) {
                analysis.risk_level = 'medium';
            }
        });
        
        return Array.from(ipMap.values());
    } catch (error) {
        console.error('Error analyzing IPs:', error);
        return [];
    }
};

// Clear/delete locations (if your API supports it)
export const clearLocations = async (daysOlderThan?: number): Promise<void> => {
    try {
        let endpoint = `${LOCATIONS_API_ENDPOINT}clear/`;
        if (daysOlderThan) {
            endpoint += `?days=${daysOlderThan}`;
        }
        
        const response = await apiFetch(endpoint, { method: 'DELETE' });
        if (response.ok) {
            revalidatePath(LOCATIONS_PAGE_PATH);
        }
    } catch (error) {
        console.error('Error clearing locations:', error);
        throw error;
    }
};

// Export locations
export const exportLocations = async (
    format: 'csv' | 'json' = 'csv',
    filters?: T.LocationFilters
): Promise<Blob> => {
    try {
        const params = new URLSearchParams();
        
        if (filters) {
            if (filters.search) params.append('search', filters.search);
            if (filters.user_id) params.append('user_id', filters.user_id.toString());
            if (filters.ip) params.append('ip', filters.ip);
            if (filters.city) params.append('city', filters.city);
            if (filters.region) params.append('region', filters.region);
            if (filters.start_date) params.append('start_date', filters.start_date);
            if (filters.end_date) params.append('end_date', filters.end_date);
        }
        
        params.append('export', format);
        
        const response = await apiFetch(`${LOCATIONS_API_ENDPOINT}export/?${params.toString()}`);
        return response.blob();
    } catch (error) {
        console.error('Error exporting locations:', error);
        throw new Error('Failed to export locations');
    }
};

// Get geolocation data for an IP (if you have a separate geolocation service)
export const getGeolocationData = async (ip: string): Promise<T.GeolocationData | null> => {
    try {
        // This would use a geolocation API service
        // Example: ipinfo.io, ipapi.co, etc.
        // You would need to configure this based on your service
        
        // For now, return null - you can implement this later
        return null;
    } catch (error) {
        console.error('Error fetching geolocation data:', error);
        return null;
    }
};