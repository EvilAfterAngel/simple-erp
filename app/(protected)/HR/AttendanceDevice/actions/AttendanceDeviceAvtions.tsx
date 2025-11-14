'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { createPaginatedResponseSchema, kioskDeviceSchema,KioskDeviceCreatePayload } from '../types/AttendanceDeviceTypes';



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
            errorMessage = errorData?.detail || JSON.stringify(errorData);
        }
    } catch (e) {
        errorMessage = `API Error: ${response.status} ${response.statusText}`;
    }
    console.error("API Error:", errorMessage, { response, errorData });
    throw new Error(errorMessage);
}

// --- Generic API Fetcher ---
async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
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
const KIOSK_API_ENDPOINT = 'attendance/admin/kiosks/';
const paginatedKioskDeviceSchema = createPaginatedResponseSchema(kioskDeviceSchema);

export async function getKioskDevices(page = 1) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}?page=${page}`);
    const data = await response.json();
    return paginatedKioskDeviceSchema.parse(data);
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

export async function updateKioskDevice(id: number, payload: KioskDeviceCreatePayload) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/`, {
        method: 'PUT',
        body: JSON.stringify(payload),
    });
    const updatedDevice = await response.json();
    revalidatePath('/dashboard/attendance/devices');
    return { success: true, data: kioskDeviceSchema.parse(updatedDevice) };
}

export async function deleteKioskDevice(id: number) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/`, {
        method: 'DELETE',
    });
    revalidatePath('/dashboard/attendance/devices');
    return { success: true };
}

export async function regenerateKioskKeys(id: number) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/regenerate-keys/`, {
        method: 'POST',
    });
    const data = await response.json();
    revalidatePath('/dashboard/attendance/devices');
    return { success: true, data };
}