'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { IAttendance, attendanceApiSchema, ICreateAttendanceRecordRequest, createPaginatedResponseSchema, PaginatedResponse, IUpdateAttendanceRecordRequest } from "../types/attendance-records-types";
import { getValidAccessToken } from '@/lib/auth';
import { transformAttendanceApiToUi, buildUrlWithParams } from '../utils/attendanceUtils'; // Assuming these are in utils/attendanceUtils.ts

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
            // Attempt to get a more specific error message if available
            errorMessage = errorData?.detail || errorData?.message || JSON.stringify(errorData);
        }
    } catch (e) {
        // If JSON parsing fails, just use the status text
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
    // Ensure Content-Type is set only if not sending FormData
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }
    // Construct the full URL
    const url = urlOrEndpoint.startsWith('http') ? urlOrEndpoint : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint.slice(1) : urlOrEndpoint}`;
    
    // Debugging: Log the request being made
    // console.log("API Request:", { url, method: options.method || 'GET', body: options.body ? (typeof options.body === 'string' ? 'JSON String' : 'FormData') : null });

    const response = await fetch(url, { ...options, headers, cache: 'no-store' });

    if (!response.ok) {
        return handleApiError(response);
    }
    return response;
}

const ATTENDANCE_RECORDS_ENDPOINT = 'attendance/attendance-records/';

export const getAttendanceRecords = async (filters: {
    [key: string]: string | number;
} = {}): Promise<PaginatedResponse<IAttendance>> => {
    const url = buildUrlWithParams(ATTENDANCE_RECORDS_ENDPOINT, filters);
    const response = await apiFetch(url);
    const jsonData = await response.json();
    const paginatedSchema = createPaginatedResponseSchema(attendanceApiSchema);

    let parsedData;
    try {
        parsedData = paginatedSchema.parse(jsonData);
    } catch (error) {
        console.error("Zod validation error in getAttendanceRecords:", error);
        throw new Error("Failed to parse attendance records from API.");
    }
    const transformedResults = parsedData.results.map((apiRecord) => {
        return transformAttendanceApiToUi(apiRecord); // <-- This is key
    });

    return {
        ...parsedData,
        results: transformedResults,
    };
};

export const getAttendanceRecordById = async (id: number): Promise<IAttendance> => {
    const response = await apiFetch(`${ATTENDANCE_RECORDS_ENDPOINT}${id}/`);
    const jsonData = await response.json();
    let parsedData;
    try {
        parsedData = attendanceApiSchema.parse(jsonData);
    } catch (error) {
        console.error(`Zod validation error in getAttendanceRecordById ${id}:`, error);
        throw new Error(`Failed to parse attendance record ${id} from API.`);
    }
    
    return transformAttendanceApiToUi(parsedData);
};

export const createAttendanceRecord = async (data: ICreateAttendanceRecordRequest): Promise<IAttendance> => {
    const response = await apiFetch(ATTENDANCE_RECORDS_ENDPOINT, { 
        method: 'POST', 
        body: JSON.stringify(data) 
    });
    revalidatePath('/attendance-records'); // Revalidate the list page
    
    const jsonData = await response.json();
    let parsedData;
    try {
        parsedData = attendanceApiSchema.parse(jsonData);
    } catch (error) {
        console.error("Zod validation error in createAttendanceRecord:", error);
        throw new Error("Failed to parse newly created attendance record.");
    }

    return transformAttendanceApiToUi(parsedData);
};

export const updateAttendanceRecord = async (id: number, data: IUpdateAttendanceRecordRequest): Promise<IAttendance> => {
    const response = await apiFetch(`${ATTENDANCE_RECORDS_ENDPOINT}${id}/`, { 
        method: 'PATCH', 
        body: JSON.stringify(data) 
    });
    revalidatePath('/attendance-records'); // Revalidate the list page
    revalidatePath(`/attendance-records/${id}`); // Revalidate the detail page for this record

    const jsonData = await response.json();
    // Debugging: Log response from update
    // console.log(`API Response (updateAttendanceRecord ${id}):`, JSON.stringify(jsonData, null, 2));
    
    let parsedData;
    try {
        parsedData = attendanceApiSchema.parse(jsonData);
    } catch (error) {
        console.error(`Zod validation error in updateAttendanceRecord ${id}:`, error);
        throw new Error(`Failed to parse updated attendance record ${id}.`);
    }

    return transformAttendanceApiToUi(parsedData);
};

export const deleteAttendanceRecord = async (id: number): Promise<void> => {
    await apiFetch(`${ATTENDANCE_RECORDS_ENDPOINT}${id}/`, { 
        method: 'DELETE' 
    });
    revalidatePath('/attendance-records'); // Revalidate the list page
    // No revalidation for detail page as it will be gone
};