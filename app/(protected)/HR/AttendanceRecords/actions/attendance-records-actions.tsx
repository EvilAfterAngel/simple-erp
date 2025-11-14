'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { IAttendance, attendanceApiSchema, ICreateOrUpdateAttendanceRecordRequest, createPaginatedResponseSchema, PaginatedResponse } from "../types/attendance-records-types";
import { getValidAccessToken } from '@/lib/auth';
import { transformAttendanceApiToUi, buildUrlWithParams } from '../utils/attendanceUtils';
import z from 'zod';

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
        throw new Error("Failed to parse API response.");
    }
}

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

const ATTENDANCE_RECORDS_ENDPOINT = 'attendance/attendance-records/';

export const getAttendanceRecords = async (filters: {
    [key: string]: string | number | boolean | undefined | null;
    page?: number;
    page_size?: number; // Ensure page_size is passed here
} = {}): Promise<PaginatedResponse<IAttendance>> => {
    // ... (existing code)
    const url = buildUrlWithParams(ATTENDANCE_RECORDS_ENDPOINT, filters);
    const response = await apiFetch(url);
    const jsonData = await response.json();
    const paginatedSchema = createPaginatedResponseSchema(attendanceApiSchema); // Assuming this schema includes count, next, previous

    let parsedData;
    try {
        parsedData = paginatedSchema.parse(jsonData);
    } catch (error) {
        console.error("Zod validation error in getAttendanceRecords:", error);
        throw new Error("Failed to parse attendance records from API.");
    }
    const transformedResults = parsedData.results.map((apiRecord) => {
        return transformAttendanceApiToUi(apiRecord);
    });

    return {
        ...parsedData, // This should already contain count, next, previous
        results: transformedResults,
    };
};

export const getAttendanceRecordById = async (id: number): Promise<IAttendance> => {
    const parsedData = await apiFetchAndParse(
        attendanceApiSchema,
        `${ATTENDANCE_RECORDS_ENDPOINT}${id}/`
    );
    return transformAttendanceApiToUi(parsedData);
};

export const createAttendanceRecord = async (data: ICreateOrUpdateAttendanceRecordRequest): Promise<IAttendance> => {
    const response = await apiFetch(ATTENDANCE_RECORDS_ENDPOINT, { 
        method: 'POST', 
        body: JSON.stringify(data) 
    });
    revalidatePath('/attendance-records');
    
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

export const updateAttendanceRecord = async (id: number, data: ICreateOrUpdateAttendanceRecordRequest): Promise<IAttendance> => {
    const response = await apiFetch(`${ATTENDANCE_RECORDS_ENDPOINT}${id}/`, { 
        method: 'PATCH', 
        body: JSON.stringify(data) 
    });
    revalidatePath('/attendance-records');
    revalidatePath(`/attendance-records/${id}`);

    const jsonData = await response.json();    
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
    revalidatePath('/attendance-records');
};