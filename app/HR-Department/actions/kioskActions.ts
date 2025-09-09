// app\HR-Department\actions\kioskActions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import HmacSHA256 from 'crypto-js/hmac-sha256';
import {
    KioskStatusRequest, KioskActionRequest, KioskStatusResponse, KioskActionResponse,
    kioskStatusResponseSchema, kioskActionResponseSchema, KioskDeviceCreatePayload,
    kioskDeviceSchema, KioskCredentials, KioskPunchRequest, KioskPunchResponse,
    kioskCredentialsSchema, kioskActionResponseLenientSchema, KioskActionResponseLenient
} from '../types/kioskTypes';
import { createPaginatedResponseSchema } from '../types/commonTypes';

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

// --- KIOSK ACTION/STATUS API HELPER ---
async function apiFetchKiosk(
    endpoint: string,
    body: object,
    apiKey: string,
    secretKey: string
): Promise<Response> {
    if (!apiKey || !secretKey) {
        throw new Error("Kiosk API Key or Secret Key was not provided to the action.");
    }
    const timestamp = Math.floor(Date.now() / 1000);
    const bodyString = JSON.stringify(body);
    const message = `${timestamp}.${bodyString}`;
    const signature = HmacSHA256(message, secretKey).toString();
    const headers = new Headers();
    headers.set('Content-Type', 'application/json');
    headers.set('X-Kiosk-Api-Key', apiKey);
    headers.set('X-Kiosk-Timestamp', String(timestamp));
    headers.set('X-Kiosk-Signature', signature);

    const url = `${API_BASE_URL}${endpoint}`;

    const response = await fetch(url, {
        method: 'POST',
        headers,
        body: bodyString,
        cache: 'no-store',
    });

    if (!response.ok) {
        const errorData = await response.json();
        const errorMessage = errorData?.error || `API Error: ${response.status}`;
        throw new Error(errorMessage);
    }

    return response;
}

// --- KIOSK-SPECIFIC SERVER ACTIONS ---

export const getKioskStatus = async (payload: KioskStatusRequest, credentials: KioskCredentials): Promise<KioskStatusResponse> => {
    const response = await apiFetchKiosk('attendance/kiosk/status/', payload, credentials.apiKey, credentials.secretKey);
    const jsonData = await response.json();
    return kioskStatusResponseSchema.parse(jsonData);
};

export const performKioskAction = async (payload: KioskActionRequest, credentials: KioskCredentials): Promise<KioskActionResponse> => {
    const response = await apiFetchKiosk('attendance/kiosk/action/', payload, credentials.apiKey, credentials.secretKey);
    const jsonData = await response.json();
    
    // First try strict validation
    const strictResult = kioskActionResponseSchema.safeParse(jsonData);
    if (strictResult.success) {
        return strictResult.data;
    }
    
    // If strict validation fails, try lenient validation and log warnings
    console.warn('Strict validation failed, using lenient validation:', strictResult.error);
    const lenientResult = kioskActionResponseLenientSchema.parse(jsonData);
    
    // Return as the strict type but be aware some fields might be missing/incorrect
    return lenientResult as KioskActionResponse;
};

export const performKioskActionSafe = async (payload: KioskActionRequest, credentials: KioskCredentials): Promise<KioskActionResponseLenient> => {
    const response = await apiFetchKiosk('attendance/kiosk/action/', payload, credentials.apiKey, credentials.secretKey);
    const jsonData = await response.json();
    
    const result = kioskActionResponseLenientSchema.safeParse(jsonData);
    if (!result.success) {
        console.error('Kiosk action response validation failed:', result.error);
        throw new Error('Invalid response format from kiosk action');
    }
    
    return result.data;
};

// --- NEW: Function to find kiosk by Branch ID and fetch its credentials ---
export async function getKioskDeviceByBranch(branchId: number): Promise<KioskCredentials> {
    if (!branchId) {
        throw new Error("Branch ID is required to find kiosk credentials.");
    }

    try {
        const response = await apiFetch(`attendance/kiosk/get-kiosk-by-branch/?branch_id=${branchId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${await getValidAccessToken()}`, 
            },
            cache: 'no-store',
        });

        if (!response.ok) {
            const errorData = await response.json();
            const errorMessage = errorData?.error || `Failed to find kiosk for branch ${branchId}: ${response.status}`;
            throw new Error(errorMessage);
        }

        const data = await response.json();
        const validatedData = kioskCredentialsSchema.parse(data);

        return {
            apiKey: validatedData.apiKey,
            secretKey: validatedData.secretKey,
        };

    } catch (error: any) {
        console.error(`Error fetching kiosk credentials for branch ${branchId}:`, error);
        throw new Error(error.message || `Could not find an active kiosk for branch ${branchId}.`);
    }
}
