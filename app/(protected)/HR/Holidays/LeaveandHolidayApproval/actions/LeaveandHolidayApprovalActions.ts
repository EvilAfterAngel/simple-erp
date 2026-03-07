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

// CORRECTED: Use the actual endpoints from your Django URLs
const LEAVES_ENDPOINT = 'attendance/leaves/';
const HOLIDAYS_ENDPOINT = 'attendance/holidays/';

// --- LEAVE ACTIONS ---

export async function fetchLeaveRequests(status: 'Pending' | 'Approved' | 'Rejected', page: number): Promise<PaginatedLeaveRequestResponse> {
  try {
    const url = new URL(`${API_BASE_URL}${LEAVES_ENDPOINT}`);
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
    // CORRECTED: Use the correct action endpoint from your Django view
    const actionEndpoint = payload.action === 'approve' ? 'approve/' : 'reject/';
    
    await apiFetch(`${LEAVES_ENDPOINT}${leaveId}/${actionEndpoint}`, {
      method: 'PATCH',
      body: JSON.stringify({}), // Send empty body since action is determined by URL
    });
    revalidatePath('/hr-department/approvals');
  } catch (error) {
    console.error(`Failed to set status for leave request ${leaveId}:`, error);
    throw error;
  }
}

// --- HOLIDAY ACTIONS ---

export async function fetchHolidayRequests(status: 'Pending' | 'Approved' | 'Rejected', page: number): Promise<PaginatedHolidayRequestResponse> {
    try {
        const url = new URL(`${API_BASE_URL}${HOLIDAYS_ENDPOINT}`);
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
        // CORRECTED: Use the correct action endpoint from your Django view
        const actionEndpoint = payload.action === 'approve' ? 'approve/' : 'reject/';
        
        await apiFetch(`${HOLIDAYS_ENDPOINT}${holidayId}/${actionEndpoint}`, {
            method: 'PATCH',
            body: JSON.stringify({}), // Send empty body
        });
        revalidatePath('/hr-department/approvals');
    } catch (error) {
        console.error(`Failed to set status for holiday request ${holidayId}:`, error);
        throw error;
    }
}

// --- STATISTICS ACTION ---
// NOTE: You need to implement this endpoint in Django first!

export async function fetchApprovalStatistics(): Promise<ApprovalStatistics> {
    try {
        // WARNING: This endpoint doesn't exist in your Django views!
        // You need to create it first or use an alternative approach
        
        // Option 1: Create the endpoint in Django (recommended)
        // Option 2: Calculate on frontend by fetching counts
        
        // For now, let's implement frontend calculation:
        const pendingLeavesResponse = await apiFetch(`${LEAVES_ENDPOINT}?status=Pending&page_size=1`);
        const pendingLeavesData = await pendingLeavesResponse.json();
        
        const pendingHolidaysResponse = await apiFetch(`${HOLIDAYS_ENDPOINT}?status=Pending&page_size=1`);
        const pendingHolidaysData = await pendingHolidaysResponse.json();
        
        // Get processed counts
        const approvedLeavesResponse = await apiFetch(`${LEAVES_ENDPOINT}?status=Approved&page_size=1`);
        const approvedLeavesData = await approvedLeavesResponse.json();
        
        const approvedHolidaysResponse = await apiFetch(`${HOLIDAYS_ENDPOINT}?status=Approved&page_size=1`);
        const approvedHolidaysData = await approvedHolidaysResponse.json();
        
        const totalProcessed = (approvedLeavesData.count || 0) + (approvedHolidaysData.count || 0);
        const totalApproved = (approvedLeavesData.count || 0) + (approvedHolidaysData.count || 0);
        const approvalRate = totalProcessed > 0 ? (totalApproved / totalProcessed * 100) : 0;
        
        return {
            pending_leaves: pendingLeavesData.count || 0,
            pending_holidays: pendingHolidaysData.count || 0,
            approval_rate: Math.round(approvalRate * 100) / 100 // Round to 2 decimal places
        };
        
    } catch (error) {
        console.error("Failed to fetch approval statistics:", error);
        // Return default values
        return {
            pending_leaves: 0,
            pending_holidays: 0,
            approval_rate: 0
        };
    }
}