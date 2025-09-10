// app/punch/actions/punchActions.ts
'use server';

import { API_BASE_URL } from '@/config/defaults';
import HmacSHA256 from 'crypto-js/hmac-sha256';
// V V V CORRECTED IMPORT: Ensure UniversalKioskResponse is also imported V V V
import {
    KioskActionRequest,
    KioskActionResponse,
    kioskActionResponseSchema,
    KioskCredentials,
    kioskCredentialsSchema,
    KioskStatusRequest,
    KioskStatusResponse,
    kioskStatusResponseSchema,
    UniversalKioskRequest,
    UniversalKioskResponse,
    universalKioskResponseSchema
} from '../types/punchTypes';

// --- API Error Handling (No changes needed) ---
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
            errorMessage = errorData?.detail || errorData?.error || JSON.stringify(errorData);
        }
    } catch (e) {
        errorMessage = `API Error: ${response.status} ${response.statusText}`;
    }
    console.error("API Error:", errorMessage, { response, errorData });
    throw new Error(errorMessage);
}

// --- Public API Fetcher (No changes needed) ---
async function apiFetchPublic(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const headers = new Headers(options.headers || {});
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


// =================================================================
// --- ACTION FOR UNIVERSAL KIOSK PAGE ---
// This is the primary function your kiosk page will use.
// =================================================================

export const performUniversalKioskAction = async (payload: UniversalKioskRequest): Promise<UniversalKioskResponse> => {
    const response = await apiFetchPublic('attendance/kiosk/universal-punch/', {
        method: 'POST',
        body: JSON.stringify(payload),
    });

    const jsonData = await response.json();
    return universalKioskResponseSchema.parse(jsonData);
};


// =================================================================
// --- ACTIONS FOR DEDICATED KIOSK DEVICES (HMAC SIGNATURE) ---
// These functions are for a different workflow where a device has its own identity.
// You can keep them if you plan to have both types of kiosks.
// =================================================================

/**
 * Fetches the secret key for a dedicated kiosk device.
 */
export const getKioskCredentials = async (apiKey: string): Promise<KioskCredentials> => {
    if (!apiKey) {
        throw new Error("Cannot fetch credentials without a Kiosk API Key.");
    }
    const headers = new Headers();
    headers.set('X-My-Kiosk-Api-Key', apiKey);
    const response = await apiFetchPublic('attendance/admin/kiosks/get-my-details/', {
        method: 'GET',
        headers,
    });
    const jsonData = await response.json();
    return kioskCredentialsSchema.parse(jsonData);
};

/**
 * Helper to create a secure, signed request from a dedicated kiosk.
 */
async function apiFetchKiosk(endpoint: string, body: object, apiKey: string, secretKey: string): Promise<Response> {
    const timestamp = Math.floor(Date.now() / 1000);
    const bodyString = JSON.stringify(body);
    const message = `${timestamp}.${bodyString}`;
    const signature = HmacSHA256(message, secretKey).toString();

    const headers = new Headers();
    headers.set('Content-Type', 'application/json');
    headers.set('X-Kiosk-Api-Key', apiKey);
    headers.set('X-Kiosk-Timestamp', String(timestamp));
    headers.set('X-Kiosk-Signature', signature);

    return apiFetchPublic(endpoint, {
        method: 'POST',
        headers,
        body: bodyString,
    });
}

/**
 * Performs a clock-in/out action from a dedicated kiosk.
 */
export const performKioskAction = async (payload: KioskActionRequest, credentials: KioskCredentials): Promise<KioskActionResponse> => {
    const response = await apiFetchKiosk('attendance/kiosk/action/', payload, credentials.apiKey, credentials.secretKey);
    const jsonData = await response.json();
    return kioskActionResponseSchema.parse(jsonData);
};

/**
 * Gets the current attendance status for an employee from a dedicated kiosk.
 */
export const getKioskStatus = async (payload: KioskStatusRequest, credentials: KioskCredentials): Promise<KioskStatusResponse> => {
    const response = await apiFetchKiosk('attendance/kiosk/status/', payload, credentials.apiKey, credentials.secretKey);
    const jsonData = await response.json();
    return kioskStatusResponseSchema.parse(jsonData);
};