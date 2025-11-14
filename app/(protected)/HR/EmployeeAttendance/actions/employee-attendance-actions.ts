'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import {PaginatedEmployeeList,EmployeeAttendanceReport,} from '@/app/HR-Department/EmployeeAttendance/types/employee-attendance-types';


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

const EMPLOYEE_ATTENDANCE_ENDPOINT = 'attendance/manager/employee-attendance/';

export interface GetEmployeeAttendancesOptions {
  page?: number;
  search?: string;
  branch?: number;
  ordering?: string;
  page_size?: number;
}

export interface GetEmployeeAttendanceByIdOptions {
  start_date?: string;
  end_date?: string;
}

export async function getEmployeeAttendances(
  options: GetEmployeeAttendancesOptions = {}
): Promise<PaginatedEmployeeList> {
  const params = new URLSearchParams(
    Object.entries(options).reduce((acc, [key, value]) => {
      if (value !== undefined && value !== null) {
        acc[key] = String(value);
      }
      return acc;
    }, {} as Record<string, string>)
  );
  
  const queryString = params.toString();
  const url = `${EMPLOYEE_ATTENDANCE_ENDPOINT}${queryString ? `?${queryString}` : ''}`;
  
  const response = await apiFetch(url);
  return response.json();
}

/**
 * Fetches the detailed attendance report for a single employee.
 * Corresponds to: GET /attendance/manager/employee-attendance/{id}/
 * 
 * @param employeeId - The ID of the employee to fetch the report for.
 * @param options - Optional query parameters for date range filtering.
 * @returns A promise that resolves to an EmployeeAttendanceReport object.
 */
export async function getEmployeeAttendanceById(
  employeeId: number,
  options: GetEmployeeAttendanceByIdOptions = {}
): Promise<EmployeeAttendanceReport> {
  if (!employeeId) {
    throw new Error("Employee ID is required to fetch an attendance report.");
  }
  
  // Build query parameters safely
  const params = new URLSearchParams();
  if (options.start_date) params.append('start_date', options.start_date);
  if (options.end_date) params.append('end_date', options.end_date);

  const queryString = params.toString();
  const url = `${EMPLOYEE_ATTENDANCE_ENDPOINT}${employeeId}/${queryString ? `?${queryString}` : ''}`;

  const response = await apiFetch(url);
  return response.json();
}