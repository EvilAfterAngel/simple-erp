'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { 
  IAttendance, 
  attendanceApiSchema, 
  ICreateAttendanceRecordRequest,
  IUpdateAttendanceRecordRequest,
  createPaginatedResponseSchema, 
  PaginatedResponse,
  IPunch
} from "../types/attendance-records-types";
import { getValidAccessToken } from '@/lib/auth';
import { transformAttendanceApiToUi } from '../utils/attendanceUtils';
import z from 'zod';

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

// Helper function to parse API responses with Zod validation
async function apiFetchAndParse<T extends z.ZodTypeAny>(
    schema: T,
    urlOrEndpoint: string,
    options: RequestInit = {}
): Promise<z.infer<T>> {
    const response = await apiFetch(urlOrEndpoint, options);
    const jsonData = await response.json();
    try {
        return schema.parse(jsonData);
    } catch (error) {
        console.error(`Zod validation error for URL ${urlOrEndpoint}:`, error);
        console.error('Raw response data:', jsonData);
        throw new Error(`Failed to parse API response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

// CORRECTED: Use the actual endpoint from Django URLs
const ATTENDANCE_ENDPOINT = 'attendance/attendance/';

// Helper to build URL with query parameters
function buildUrlWithParams(baseUrl: string, params: Record<string, string | number | boolean | undefined | null>): string {
    const url = new URL(baseUrl, API_BASE_URL);
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            url.searchParams.append(key, String(value));
        }
    });
    return url.toString();
}

export const getAttendanceRecords = async (filters: {
    [key: string]: string | number | boolean | undefined | null;
    page?: number;
    page_size?: number;
} = {}): Promise<PaginatedResponse<IAttendance>> => {
    const url = buildUrlWithParams(ATTENDANCE_ENDPOINT, filters);
    const response = await apiFetch(url);
    const jsonData = await response.json();
    const paginatedSchema = createPaginatedResponseSchema(attendanceApiSchema);

    let parsedData;
    try {
        parsedData = paginatedSchema.parse(jsonData);
    } catch (error) {
        console.error("Zod validation error in getAttendanceRecords:", error);
        console.error('Raw API response:', jsonData);
        throw new Error("Failed to parse attendance records from API.");
    }
    
    const transformedResults = parsedData.results.map((apiRecord) => {
        return transformAttendanceApiToUi(apiRecord);
    });

    return {
        ...parsedData,
        results: transformedResults,
    };
};

export const getAttendanceRecordById = async (id: number): Promise<IAttendance> => {
    const parsedData = await apiFetchAndParse(
        attendanceApiSchema,
        `${ATTENDANCE_ENDPOINT}${id}/`
    );
    return transformAttendanceApiToUi(parsedData);
};

// New: Get current user's attendance status
export const getAttendanceStatus = async (): Promise<any> => {
    const response = await apiFetch(`${ATTENDANCE_ENDPOINT}status/`);
    return await response.json();
};

// New: Clock in action
export const clockIn = async (): Promise<IAttendance> => {
    const response = await apiFetch(`${ATTENDANCE_ENDPOINT}clock-in/`, {
        method: 'POST',
    });
    
    revalidatePath('/HR/attendance');
    revalidatePath('/attendance');
    revalidatePath('/dashboard'); // If you have a dashboard
    
    const jsonData = await response.json();
    let parsedData;
    try {
        parsedData = attendanceApiSchema.parse(jsonData);
    } catch (error) {
        console.error("Zod validation error in clockIn:", error);
        console.error('Raw response:', jsonData);
        throw new Error("Failed to parse clock-in response.");
    }

    return transformAttendanceApiToUi(parsedData);
};

// New: Clock out action
export const clockOut = async (): Promise<IAttendance> => {
    const response = await apiFetch(`${ATTENDANCE_ENDPOINT}clock-out/`, {
        method: 'POST',
    });
    
    revalidatePath('/HR/attendance');
    revalidatePath('/attendance');
    revalidatePath('/dashboard');
    
    const jsonData = await response.json();
    let parsedData;
    try {
        parsedData = attendanceApiSchema.parse(jsonData);
    } catch (error) {
        console.error("Zod validation error in clockOut:", error);
        console.error('Raw response:', jsonData);
        throw new Error("Failed to parse clock-out response.");
    }

    return transformAttendanceApiToUi(parsedData);
};

// For creating attendance records manually (admin only)
export const createAttendanceRecord = async (data: ICreateAttendanceRecordRequest): Promise<IAttendance> => {
    const response = await apiFetch(ATTENDANCE_ENDPOINT, { 
        method: 'POST', 
        body: JSON.stringify(data) 
    });
    
    revalidatePath('/HR/attendance');
    revalidatePath('/attendance');
    
    const jsonData = await response.json();
    let parsedData;
    try {
        parsedData = attendanceApiSchema.parse(jsonData);
    } catch (error) {
        console.error("Zod validation error in createAttendanceRecord:", error);
        console.error('Raw response:', jsonData);
        throw new Error("Failed to parse newly created attendance record.");
    }

    return transformAttendanceApiToUi(parsedData);
};

// For updating attendance records (admin only - can update punches)
export const updateAttendanceRecord = async (
  id: number, 
  updateData: IUpdateAttendanceRecordRequest
): Promise<IAttendance> => {
  try {
    const response = await apiFetch(`${ATTENDANCE_ENDPOINT}${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(updateData),
    });

    revalidatePath('/HR/attendance');
    revalidatePath('/attendance');
    revalidatePath(`/HR/AttendanceRecords/${id}`);
    revalidatePath(`/attendance/${id}`);
    
    const jsonData = await response.json();
    let parsedData;
    try {
      parsedData = attendanceApiSchema.parse(jsonData);
    } catch (error) {
      console.error("Zod validation error in updateAttendanceRecord:", error);
      console.error('Raw response:', jsonData);
      throw new Error("Failed to parse updated attendance record.");
    }

    return transformAttendanceApiToUi(parsedData);
  } catch (error) {
    console.error('Error updating attendance record:', error);
    throw error;
  }
};

export const deleteAttendanceRecord = async (id: number): Promise<void> => {
    await apiFetch(`${ATTENDANCE_ENDPOINT}${id}/`, { 
        method: 'DELETE' 
    });
    
    revalidatePath('/HR/attendance');
    revalidatePath('/attendance');
};

// New: Export attendance data to CSV
export const exportAttendanceCSV = async (filters: Record<string, string | number | boolean | undefined | null> = {}): Promise<Blob> => {
    const url = buildUrlWithParams(`${ATTENDANCE_ENDPOINT}export-csv/`, filters);
    const response = await apiFetch(url);
    
    if (!response.ok) {
        await handleApiError(response);
    }
    
    return await response.blob();
};

// New: Get my attendance (user-specific)
export const getMyAttendance = async (filters: {
    [key: string]: string | number | boolean | undefined | null;
    page?: number;
    page_size?: number;
} = {}): Promise<PaginatedResponse<IAttendance>> => {
    const url = buildUrlWithParams(`${ATTENDANCE_ENDPOINT}my-attendance/`, filters);
    const response = await apiFetch(url);
    const jsonData = await response.json();
    const paginatedSchema = createPaginatedResponseSchema(attendanceApiSchema);

    let parsedData;
    try {
        parsedData = paginatedSchema.parse(jsonData);
    } catch (error) {
        console.error("Zod validation error in getMyAttendance:", error);
        console.error('Raw API response:', jsonData);
        throw new Error("Failed to parse my attendance records from API.");
    }
    
    const transformedResults = parsedData.results.map((apiRecord) => {
        return transformAttendanceApiToUi(apiRecord);
    });

    return {
        ...parsedData,
        results: transformedResults,
    };
};