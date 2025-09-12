//actions/dashboard.ts
'use server';
import { API_BASE_URL } from '@/config/defaults';
import { 
  DashboardStats, 
  MonthlySummary, 
  RecentAttendance, 
  dashboardStatsSchema,
  monthlySummarySchema,
  recentAttendanceSchema,
} from '../types/dashboardTypes';
import { getValidAccessToken } from '@/lib/auth';

// This error handler is fine, no changes needed.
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

// This fetch utility is fine, no changes needed.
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

// Dashboard endpoints
const DASHBOARD_BASE_ENDPOINT = 'attendance/dashboard/';

export async function getDashboardSummary(): Promise<DashboardStats> {
  try {
    const response = await apiFetch(DASHBOARD_BASE_ENDPOINT);
    const data = await response.json();
    const parsedData = dashboardStatsSchema.parse(data);
    return parsedData;
  } catch (error) {
    console.error("Failed to fetch dashboard summary:", error);
    throw new Error("Failed to load dashboard summary data. Please try again later.");
  }
}

export async function getRecentAttendance(): Promise<RecentAttendance[]> {
  try {
    const response = await apiFetch(`${DASHBOARD_BASE_ENDPOINT}recent-attendance/`);
    // CHANGED: Correctly parse the JSON body before validating with Zod
    const data = await response.json();
    const parsedData = recentAttendanceSchema.array().parse(data);
    return parsedData;
  } catch (error) {
    console.error("Failed to fetch recent attendance:", error);
    throw new Error("Failed to load recent attendance data. Please try again later.");
  }
}

export async function getMonthlySummary(year?: number): Promise<MonthlySummary[]> {
  try {
    // Construct the URL with the optional year parameter
    const endpoint = year 
      ? `${DASHBOARD_BASE_ENDPOINT}monthly-summary/?year=${year}`
      : `${DASHBOARD_BASE_ENDPOINT}monthly-summary/`;
      
    const response = await apiFetch(endpoint);
    const data = await response.json();
    
    // Validate the data against the Zod schema
    const parsedData = monthlySummarySchema.array().parse(data);
    return parsedData;

  } catch (error) {
    console.error('Failed to fetch monthly summary:', error);
    throw new Error('Could not load monthly summary data.');
  }
}

