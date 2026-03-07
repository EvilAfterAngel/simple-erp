'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { 
  createPaginatedResponseSchema, 
  kioskDeviceSchema,
  KioskDeviceCreatePayload 
} from '../types/AttendanceDeviceTypes';

// --- API Error Handling ---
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
            errorMessage = errorData?.detail || errorData?.message || JSON.stringify(errorData);
        }
    } catch (e) {
        errorMessage = `API Error: ${response.status} ${response.statusText}`;
    }
    console.error("API Error:", errorMessage, { response, errorData });
    throw new Error(errorMessage);
}

// --- Generic API Fetcher ---
export async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const url = urlOrEndpoint.startsWith('http') ? urlOrEndpoint : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint.slice(1) : urlOrEndpoint}`;

    const response = await fetch(url, { ...options, headers, cache: 'no-store' });

    if (!response.ok) {
        return handleApiError(response);
    }
    return response;
}

// --- Kiosk Device Management API Calls ---
// CORRECTED: Use the actual endpoint from Django router
const KIOSK_API_ENDPOINT = 'attendance/kiosks/';
const paginatedKioskDeviceSchema = createPaginatedResponseSchema(kioskDeviceSchema);

export async function getKioskDevices(page = 1, pageSize = 10) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}?page=${page}&page_size=${pageSize}`);
    const data = await response.json();
    return paginatedKioskDeviceSchema.parse(data);
}

export async function getKioskDeviceById(id: number) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/`);
    const data = await response.json();
    return kioskDeviceSchema.parse(data);
}

export async function createKioskDevice(payload: KioskDeviceCreatePayload) {
    const response = await apiFetch(KIOSK_API_ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    const newDevice = await response.json();
    revalidatePath('/dashboard/attendance/devices');
    return { success: true, data: kioskDeviceSchema.parse(newDevice) };
}

// Use PATCH for partial updates (or PUT if your API requires full replacement)
export async function updateKioskDevice(id: number, payload: Partial<KioskDeviceCreatePayload>) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/`, {
        method: 'PATCH', // Changed from PUT to PATCH
        body: JSON.stringify(payload),
    });
    const updatedDevice = await response.json();
    revalidatePath('/dashboard/attendance/devices');
    revalidatePath(`/dashboard/attendance/devices/${id}`);
    return { success: true, data: kioskDeviceSchema.parse(updatedDevice) };
}

// If you need PUT for full updates, create a separate function
export async function replaceKioskDevice(id: number, payload: KioskDeviceCreatePayload) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/`, {
        method: 'PUT',
        body: JSON.stringify(payload),
    });
    const updatedDevice = await response.json();
    revalidatePath('/dashboard/attendance/devices');
    revalidatePath(`/dashboard/attendance/devices/${id}`);
    return { success: true, data: kioskDeviceSchema.parse(updatedDevice) };
}

export async function deleteKioskDevice(id: number) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/`, {
        method: 'DELETE',
    });
    revalidatePath('/dashboard/attendance/devices');
    return { success: true };
}

// WARNING: This endpoint doesn't exist in your Django URLs!
// You need to add it to your Django ViewSet first
export async function regenerateKioskKeys(id: number) {
    try {
        // Check if this endpoint exists - it's not in your Django URLs
        const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/regenerate-keys/`, {
            method: 'POST',
        });
        const data = await response.json();
        revalidatePath('/dashboard/attendance/devices');
        revalidatePath(`/dashboard/attendance/devices/${id}`);
        return { success: true, data };
    } catch (error) {
        console.error('Failed to regenerate keys. This endpoint might not exist:', error);
        throw new Error('Key regeneration is not supported by the API.');
    }
}