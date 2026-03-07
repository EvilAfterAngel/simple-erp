'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { EmployeeAttendanceDetail, EmployeeSummary } from '../types/employee-summariesType';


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
    } catch (e) {}
    console.error("API Error:", errorMessage, { response, errorData });
    throw new Error(errorMessage);
}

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

// Correct endpoints based on your Django URLs
const ATTENDANCE_ENDPOINT = 'attendance/';
const EMPLOYEES_ENDPOINT = 'employees/';

export interface EmployeeSummaryFilters {
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
  branch?: string;
  search?: string;
}

export interface AttendanceRecord {
  id: string;
  timestamp: string;
  total_hours: number;
  overtime_hours: number;
  status?: string;
  check_in?: string;
  check_out?: string;
}

export interface PaginatedEmployeeSummaryResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: EmployeeSummary[];
}

export const getEmployeeSummaries = async (
  filters: EmployeeSummaryFilters = {}
): Promise<PaginatedEmployeeSummaryResponse> => {
  try {
    const queryParams = new URLSearchParams();
    
    if (filters.start_date) queryParams.append('start_date', filters.start_date);
    if (filters.end_date) queryParams.append('end_date', filters.end_date);
    if (filters.page) queryParams.append('page', filters.page.toString());
    if (filters.page_size) queryParams.append('page_size', filters.page_size.toString());
    if (filters.branch) queryParams.append('branch', filters.branch);
    if (filters.search) queryParams.append('search', filters.search);

    // FIXED: Use the correct endpoint - matches your Django URL
    const url = `attendance/attendance-summaries/?${queryParams.toString()}`;  // CHANGED!
    const response = await apiFetch(url, { method: 'GET' });

    const data: PaginatedEmployeeSummaryResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching employee summaries:', error);
    throw error;
  }
};

export const getEmployeeSummariesCsvExportUrl = async (
    filters: Omit<EmployeeSummaryFilters, 'page' | 'page_size'> = {}
): Promise<string> => {
    const queryParams = new URLSearchParams();
    if (filters.start_date) queryParams.append('start_date', filters.start_date);
    if (filters.end_date) queryParams.append('end_date', filters.end_date);
    if (filters.branch) queryParams.append('branch', filters.branch);
    if (filters.search) queryParams.append('search', filters.search);

    const queryString = queryParams.toString();
    // FIXED: This uses AttendanceViewSet.export_csv - correct endpoint
    const endpoint = `attendance/employee-summaries/export-csv/`;  // THIS IS CORRECT!
    
    return `${API_BASE_URL}${endpoint}?${queryString}`;
};

export const getEmployeeAttendanceLog = async (
  employeeId: string,
  startDate?: string,
  endDate?: string
): Promise<EmployeeAttendanceDetail> => {
  try {
    const queryParams = new URLSearchParams();
    if (startDate) queryParams.append('start_date', startDate);
    if (endDate) queryParams.append('end_date', endDate);
    
    const queryString = queryParams.toString();
    // FIXED: This uses EmployeeViewSet.employee_attendance action
    const url = `attendance/employees/${employeeId}/attendance${queryString ? `?${queryString}` : ''}`;  // ADDED 'attendance/' prefix
    
    const response = await apiFetch(url);
    const data: EmployeeAttendanceDetail = await response.json();
    return data;
  } catch (error) {
    console.error(`Error fetching attendance log for employee ${employeeId}:`, error);
    throw error;
  }
};

export const revalidateEmployeeSummaries = async (): Promise<void> => {
  revalidatePath('/HR/Attendance-Summary');
};

export const getEmployeeSummaryById = async (
  employeeId: string,
  filters?: {
    start_date?: string;
    end_date?: string;
  }
): Promise<EmployeeSummary> => {
  try {
    const queryParams = new URLSearchParams();
    
    if (filters?.start_date) queryParams.append('start_date', filters.start_date);
    if (filters?.end_date) queryParams.append('end_date', filters.end_date);
    
    const queryString = queryParams.toString();
    // This matches the retrieve endpoint you just created
    const url = `attendance/attendance-summaries/${employeeId}/${queryString ? `?${queryString}` : ''}`;
    
    const response = await apiFetch(url, { method: 'GET' });

    const data: EmployeeSummary = await response.json();
    return data;
  } catch (error) {
    console.error(`Error fetching employee summary for ID ${employeeId}:`, error);
    throw error;
  }
};