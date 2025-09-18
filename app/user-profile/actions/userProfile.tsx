// app/userprofile/actions/userProfile.tsx
'use server';

import { z, type ZodIssue } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../types/userProfile';
import { Attendance, attendanceApiSchema, paginatedAttendanceSchema, PaginatedResponse } from '../types/userProfile';


async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const url = urlOrEndpoint.startsWith('http')
        ? urlOrEndpoint
        : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint : `/${urlOrEndpoint}`}`;

    const response = await fetch(url, { ...options, headers, cache: 'no-store' });

    if (!response.ok) {
        let errorMessage = `API Error: ${response.status} ${response.statusText}`;
        try {
            const errorData = await response.json();
            errorMessage = errorData?.detail || errorData?.message || JSON.stringify(errorData);
        } catch (e: unknown) { // Fix: Add type annotation
            // Fallback if parsing fails
            console.error('Failed to parse error response:', e);
        }
        console.error("API Error:", { url, status: response.status, errorMessage });
        throw new Error(errorMessage);
    }
    return response;
}
const buildQueryParams = (params: Record<string, string | number | undefined | null>) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            queryParams.set(key, String(value));
        }
    });
    return queryParams.toString();
};

const PROFILE_ME_ENDPOINT = 'profile/me/';
const PROFILE_IMAGE_ENDPOINT = 'profile/image/';
const PROFILE_GROUPS_ENDPOINT = 'profile/groups/';
const CHANGE_PASSWORD_ENDPOINT = 'users/change-password/';
const PROFILE_REVALIDATION_PATHS = ['/profile', '/dashboard'];

export const getUserProfile = async (userId: number): Promise<T.UserProfile> => {
    try {
        const response = await apiFetch(PROFILE_ME_ENDPOINT);
        const jsonData = await response.json();
        return T.userProfileApiSchema.parse(jsonData);
    } catch (error) {
        console.error("getUserProfile - Error:", error);
        throw new Error(`Failed to fetch user profile: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const updateUserProfileDetails = async (data: T.UserProfileUpdatePayload): Promise<T.UserProfile> => {
    // ... try block is the same
    try {
        const validatedData = T.userProfileUpdatePayloadSchema.parse(data);

        const response = await apiFetch(PROFILE_ME_ENDPOINT, {
            method: 'PATCH',
            body: JSON.stringify(validatedData),
        });

        const jsonData = await response.json();
        const result = T.userProfileApiSchema.parse(jsonData);

        PROFILE_REVALIDATION_PATHS.forEach(path => revalidatePath(path));
        return result;
    } catch (error) {
        console.error("updateUserProfileDetails - Error:", error);
        if (error instanceof z.ZodError) {
            // CORRECTED CODE HERE
            const formattedErrors = error.issues // Use .issues instead of .errors
                .map((e: ZodIssue) => `${e.path.join('.')}: ${e.message}`) // Type the parameter 'e'
                .join(', ');
            throw new Error(`Validation failed: ${formattedErrors}`);
        }
        throw error;
    }
};

export const updateUserProfileImage = async (file: File): Promise<T.ProfileImage> => {
    try {
        const formData = new FormData();
        formData.append('image', file);

        // Use PATCH instead of PUT since your Django viewset uses PATCH for partial updates
        const response = await apiFetch(PROFILE_IMAGE_ENDPOINT, {
            method: 'PATCH',
            body: formData,
        });

        const jsonData = await response.json();
        const result = T.profileImageApiSchema.parse(jsonData);

        revalidatePath('/profile');
        return result;
    } catch (error) {
        console.error("updateUserProfileImage - Error:", error);
        throw new Error(`Failed to update profile image: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const deleteUserProfileImage = async (): Promise<T.ProfileImage> => {
    try {
        const response = await apiFetch(PROFILE_IMAGE_ENDPOINT, { 
            method: 'DELETE' 
        });
        
        // Parse the response from the server which contains { image: null }
        const jsonData = await response.json();
        const result = T.profileImageApiSchema.parse(jsonData);

        revalidatePath('/profile');
        
        // Return the new state
        return result; 
    } catch (error) {
        console.error("deleteUserProfileImage - Error:", error);
        throw new Error(`Failed to delete profile image: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const getUserGroups = async (): Promise<string[]> => {
    try {
        const response = await apiFetch(PROFILE_GROUPS_ENDPOINT);
        const jsonData = await response.json();
        
        // Parse the response according to your Django viewset structure
        const parsedData = z.object({
            groups: z.array(z.string())
        }).parse(jsonData);
        
        return parsedData.groups;
    } catch (error) {
        console.error("getUserGroups - Error:", error);
        throw new Error(`Failed to fetch user groups: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const changeUserPassword = async (data: T.UserPasswordChangePayload): Promise<{ success: boolean; message: string }> => {
    try {
        const validatedData = T.userPasswordChangeSchema.parse(data);
        const payload = {
            old_password: validatedData.old_password,
            new_password: validatedData.new_password,
        };

        const response = await apiFetch(CHANGE_PASSWORD_ENDPOINT, {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        
        const responseData = await response.json();
        
        return { success: true, message: responseData.detail || "Password changed successfully." };

    } catch (error) {
        console.error("changeUserPassword - Error:", error);
        if (error instanceof z.ZodError) {
            const formattedErrors = error.issues
                .map((e: ZodIssue) => `${e.path.join('.')}: ${e.message}`)
                .join(', ');
            throw new Error(`Validation failed: ${formattedErrors}`);
        }
        throw error;
    }
};

const transformApiAttendanceToUI = (apiRecord: z.infer<typeof attendanceApiSchema>): Attendance => {
    const dateFromTimestamp = apiRecord.timestamp
        ? new Date(apiRecord.timestamp).toISOString().split('T')[0]
        : '-';

    // Use apiRecord.clock_in directly
    const clockInFormatted = apiRecord.clock_in
        ? new Date(apiRecord.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '-';

    // Use apiRecord.clock_out directly
    const clockOutFormatted = apiRecord.clock_out
        ? new Date(apiRecord.clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '-';

    const breakTimeFormatted = apiRecord.break_start_end_times.length > 0
        ? `${new Date(apiRecord.break_start_end_times[0].break_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${new Date(apiRecord.break_start_end_times[0].break_end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
        : '-';

    return {
        id: apiRecord.id,
        date: dateFromTimestamp,
        emp_id: apiRecord.emp_id,
        email: apiRecord.email,
        branch: apiRecord.branch,
        clock_in: clockInFormatted,
        clockOut: clockOutFormatted, // This should now match the transformed clock_out
        breakTime: breakTimeFormatted,
        status: apiRecord.status,
        totalHours: apiRecord.total_hours,
        timestamp: apiRecord.timestamp,
    };
};

const USER_ATTENDANCE_ENDPOINT = 'attendance/user/attendance/';

export const getUserAttendanceList = async (page?: number, itemsPerPage?: number): Promise<PaginatedResponse<Attendance>> => {
    const queryParams = buildQueryParams({
        page: page,
        page_size: itemsPerPage, // Pass itemsPerPage here
    });
    const url = `${USER_ATTENDANCE_ENDPOINT}${queryParams ? `?${queryParams}` : ''}`;

    const response = await apiFetch(url);
    const rawData = await response.json();
    const validatedRawData = paginatedAttendanceSchema.parse(rawData);
    const uiDataResults: Attendance[] = validatedRawData.results.map(transformApiAttendanceToUI);
    const uiPaginatedResponse: PaginatedResponse<Attendance> = {
        count: validatedRawData.count,
        next: validatedRawData.next,
        previous: validatedRawData.previous,
        results: uiDataResults,
    };
    return uiPaginatedResponse;
};