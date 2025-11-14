// app/HR-Department/Holidays/LeaveandHolidayApproval/actions/LeaveandHolidayApprovalActions.ts

'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import {
  ApprovalStatistics,
  PaginatedLeaveRequestResponse,
  PaginatedHolidayRequestResponse,
  SetStatusPayload
} from '../types/LeaveandHolidayApprovalTypes';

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
        // Fallback if JSON parsing fails
    }
    console.error("API Error Details:", { url: response.url, status: response.status, statusText: response.statusText, errorMessage, errorData });
    throw new Error(errorMessage);
}

async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) {
        throw new Error("Authentication failed: No access token.");
    }
    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (!(options.body instanceof FormData) && (options.body || ['POST', 'PUT', 'PATCH'].includes(options.method?.toUpperCase() || 'GET'))) {
        headers.set('Content-Type', 'application/json');
    }
    const url = urlOrEndpoint.startsWith('http') ? urlOrEndpoint : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint.slice(1) : urlOrEndpoint}`;
    const response = await fetch(url, { ...options, headers, cache: 'no-store' });

    if (!response.ok) {
        await handleApiError(response);
    }
    return response;
}


const LEAVE_APPROVAL_ENDPOINT = 'attendance/approvals/leaves/';
const HOLIDAY_APPROVAL_ENDPOINT = 'attendance/approvals/holidays/';

// --- LEAVE ACTIONS ---

export async function fetchLeaveRequests(status: 'Pending' | 'Approved' | 'Rejected', page: number): Promise<PaginatedLeaveRequestResponse> {
  try {
    const url = new URL(`${API_BASE_URL}${LEAVE_APPROVAL_ENDPOINT}`);
    url.searchParams.append('status', status);
    url.searchParams.append('page', String(page));
    const response = await apiFetch(url.toString());
    return await response.json();
  } catch (error) {
    console.error(`Failed to fetch ${status} leave requests:`, error);
    throw error;
  }
}

export async function setLeaveRequestStatus(leaveId: number, payload: SetStatusPayload): Promise<void> {
  try {
    await apiFetch(`${LEAVE_APPROVAL_ENDPOINT}${leaveId}/set-status/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    revalidatePath('/hr-department/approvals'); // More generic path
  } catch (error) {
    console.error(`Failed to set status for leave request ${leaveId}:`, error);
    throw error;
  }
}


// --- HOLIDAY ACTIONS (NEW) ---

export async function fetchHolidayRequests(status: 'Pending' | 'Approved' | 'Rejected', page: number): Promise<PaginatedHolidayRequestResponse> {
    try {
        const url = new URL(`${API_BASE_URL}${HOLIDAY_APPROVAL_ENDPOINT}`);
        url.searchParams.append('status', status);
        url.searchParams.append('page', String(page));
        const response = await apiFetch(url.toString());
        return await response.json();
    } catch (error) {
        console.error(`Failed to fetch ${status} holiday requests:`, error);
        throw error;
    }
}

export async function setHolidayRequestStatus(holidayId: number, payload: SetStatusPayload): Promise<void> {
    try {
        await apiFetch(`${HOLIDAY_APPROVAL_ENDPOINT}${holidayId}/set-status/`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
        revalidatePath('/hr-department/approvals'); // More generic path
    } catch (error) {
        console.error(`Failed to set status for holiday request ${holidayId}:`, error);
        throw error;
    }
}


// --- SHARED STATISTICS ACTION ---

export async function fetchApprovalStatistics(): Promise<ApprovalStatistics> {
    try {
        // This endpoint is shared, so we can call it from either approval viewset
        const response = await apiFetch(`${LEAVE_APPROVAL_ENDPOINT}statistics/`);
        return await response.json();
    } catch (error) {
        console.error("Failed to fetch approval statistics:", error);
        throw error;
    }
}