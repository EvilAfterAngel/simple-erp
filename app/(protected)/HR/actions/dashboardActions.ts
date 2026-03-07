'use server';

import { API_BASE_URL } from '@/config/defaults';
import { 
  HRDashboardStats, 
  MonthlyHoursData, 
  RecentAttendanceRecord, 
  hrDashboardStatsSchema,
  monthlyHoursDataSchema,
  recentAttendanceRecordSchema,
} from '../types/dashboardTypes';
import { getValidAccessToken } from '@/lib/auth';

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
        console.error("API Error: Failed to parse JSON response.", { status: response.status, statusText: response.statusText });
    }
    console.error("API Error Details:", { url: response.url, status: response.status, statusText: response.statusText, errorMessage, errorData });
    throw new Error(errorMessage);
}

export async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) {
        console.error("Authentication failed: No access token found.");
        throw new Error("Authentication failed: No access token.");
    }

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

// CORRECTED: Use the actual endpoints from your Django URLs
const DASHBOARD_STATS_ENDPOINT = 'attendance/dashboard/stats/';
const DASHBOARD_RECENT_ATTENDANCE_ENDPOINT = 'attendance/dashboard/recent-attendance/';
// NOTE: monthly-summary endpoint doesn't exist in your Django URLs!

export async function getDashboardSummary(startDate?: string, endDate?: string): Promise<HRDashboardStats> {
  try {
    let endpoint = DASHBOARD_STATS_ENDPOINT;
    
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    
    if (params.toString()) {
      endpoint += `?${params.toString()}`;
    }
    
    const response = await apiFetch(endpoint);
    const data = await response.json();
    const parsedData = hrDashboardStatsSchema.parse(data);
    return parsedData;
  } catch (error) {
    console.error("Failed to fetch dashboard summary:", error);
    throw new Error("Failed to load dashboard summary data. Please try again later.");
  }
}

export async function getRecentAttendance(startDate?: string, endDate?: string): Promise<RecentAttendanceRecord[]> {
  try {
    let endpoint = DASHBOARD_RECENT_ATTENDANCE_ENDPOINT;
    
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    
    if (params.toString()) {
      endpoint += `?${params.toString()}`;
    }
    
    const response = await apiFetch(endpoint);
    const data = await response.json();
    const parsedData = recentAttendanceRecordSchema.array().parse(data);
    return parsedData;
  } catch (error) {
    console.error("Failed to fetch recent attendance:", error);
    throw new Error("Failed to load recent attendance data. Please try again later.");
  }
}

export async function getMonthlySummary(startDate?: string, endDate?: string): Promise<MonthlyHoursData[]> {
  try {
    // This endpoint now exists in Django views.py
    let endpoint = 'attendance/dashboard/monthly-summary/'; 
    
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    
    if (params.toString()) {
      endpoint += `?${params.toString()}`;
    }
      
    const response = await apiFetch(endpoint);
    const data = await response.json();
    
    const parsedData = monthlyHoursDataSchema.array().parse(data);
    return parsedData;

  } catch (error) {
    console.error('Failed to fetch monthly summary:', error);
    // Throwing the error is correct now, as we expect JSON.
    throw error; 
  }
}