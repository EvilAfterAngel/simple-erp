// app/attendance/actions/kioskActions.ts
'use server';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import HmacSHA256 from 'crypto-js/hmac-sha256';
import { KioskStatusRequest,KioskActionRequest,KioskStatusResponse,KioskActionResponse,kioskStatusResponseSchema,kioskActionResponseSchema, KioskDeviceCreatePayload, kioskDeviceSchema } from '../types/kioskTypes';
import { createPaginatedResponseSchema } from '../types/commonTypes';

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
    }
    console.error("API Error:", errorMessage, { response, errorData });
    throw new Error(errorMessage);
}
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

const KIOSK_API_ENDPOINT = 'attendance/admin/kiosks/';

const paginatedKioskDeviceSchema = createPaginatedResponseSchema(kioskDeviceSchema);

// === READ: Fetch a paginated list of kiosk devices ===
export async function getKioskDevices(page = 1) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}?page=${page}`);
    if (!response.ok) {
        throw new Error('Failed to fetch kiosk devices');
    }
    const data = await response.json();
    return paginatedKioskDeviceSchema.parse(data);
}

// === CREATE: Add a new kiosk device ===
export async function createKioskDevice(payload: KioskDeviceCreatePayload) {
    try {
        const response = await apiFetch(KIOSK_API_ENDPOINT, {
            method: 'POST',
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to create kiosk device');
        }

        const newDevice = await response.json();
        revalidatePath('/dashboard/attendance/devices'); // Refresh the list page
        return { success: true, data: kioskDeviceSchema.parse(newDevice) };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : 'An unknown error occurred' };
    }
}

// === UPDATE: Modify an existing kiosk device ===
export async function updateKioskDevice(id: number, payload: KioskDeviceCreatePayload) {
     try {
        const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/`, {
            method: 'PUT', // Or PATCH if your API supports it
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to update kiosk device');
        }

        const updatedDevice = await response.json();
        revalidatePath('/dashboard/attendance/devices');
        return { success: true, data: kioskDeviceSchema.parse(updatedDevice) };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : 'An unknown error occurred' };
    }
}

// === DELETE: Remove a kiosk device ===
export async function deleteKioskDevice(id: number) {
    try {
        const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/`, {
            method: 'DELETE',
        });

        if (!response.ok) {
            throw new Error('Failed to delete kiosk device');
        }

        revalidatePath('/dashboard/attendance/devices');
        return { success: true };
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : 'An unknown error occurred' };
    }
}

// === SPECIAL ACTION: Regenerate API Keys ===
export async function regenerateKioskKeys(id: number) {
    try {
        const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/regenerate-keys/`, {
            method: 'POST',
        });

        if (!response.ok) {
            throw new Error('Failed to regenerate keys');
        }
        
        const data = await response.json();
        revalidatePath('/dashboard/attendance/devices');
        return { success: true, data }; // Returns { api_key, secret_key, message }
    } catch (error) {
        return { success: false, message: error instanceof Error ? error.message : 'An unknown error occurred' };
    }
}


// ===================================================================
// KIOSK API HELPER (The most important part)
// ===================================================================

/**
 * A specialized fetch function for making secure, HMAC-signed requests to the kiosk endpoints.
 * This runs on the server, so the secret key is never exposed to the client.
 */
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

// ===================================================================
// KIOSK-SPECIFIC SERVER ACTIONS
// ===================================================================

interface KioskCredentials {
    apiKey: string;
    secretKey: string;
}

export const getKioskStatus = async (payload: KioskStatusRequest,credentials: KioskCredentials): Promise<KioskStatusResponse> => {
    const response = await apiFetchKiosk(
        'attendance/kiosk/status/',
        payload,
        credentials.apiKey,
        credentials.secretKey
    );
    const jsonData = await response.json();
    return kioskStatusResponseSchema.parse(jsonData);
};

export const performKioskAction = async (payload: KioskActionRequest,credentials: KioskCredentials): Promise<KioskActionResponse> => {
    const response = await apiFetchKiosk(
        'attendance/kiosk/action/',
        payload,
        credentials.apiKey,
        credentials.secretKey
    );
    const jsonData = await response.json();
    return kioskActionResponseSchema.parse(jsonData);
};