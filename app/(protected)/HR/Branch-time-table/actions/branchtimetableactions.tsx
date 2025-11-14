// app\HR-Department\actions\branchtimetableactions.tsx
'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { BranchAttendanceSetting, branchAttendanceSettingApiSchema, CreateBranchAttendanceSettingRequest, PaginatedBranchAttendanceSettingResponse, UpdateBranchAttendanceSettingRequest } from '../types/branchtimetableTypes';

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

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
    } catch (e) {
    }
    console.error("API Error:", errorMessage, { response, errorData });
    throw new Error(errorMessage);
}

async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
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

// --- End of unchanged helper functions ---


const BRANCH_SETTINGS_ENDPOINT = 'attendancetimes/attendance-settings/';

const buildQueryParams = (params: Record<string, string | number | undefined>) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            queryParams.set(key, String(value));
        }
    });
    return queryParams.toString();
};


export const getBranchAttendanceSettings = async (
    page: number = 1,
    pageSize: number = 10,
    ordering: string = '',
    search: string = ''
): Promise<PaginatedBranchAttendanceSettingResponse> => {
    const params = {
        page: page,
        page_size: pageSize,
        ordering: ordering,
        search: search,
    };
    const queryString = buildQueryParams(params);
    const endpoint = `${BRANCH_SETTINGS_ENDPOINT}?${queryString}`;

    const response = await apiFetch(endpoint);
    const jsonData = await response.json();
    return jsonData;
};


export const getBranchAttendanceSettingById = async (id: number): Promise<BranchAttendanceSetting> => {
    const response = await apiFetch(`${BRANCH_SETTINGS_ENDPOINT}${id}/`);
    const jsonData = await response.json();
    return branchAttendanceSettingApiSchema.parse(jsonData);
};


export const createBranchAttendanceSetting = async (data: CreateBranchAttendanceSettingRequest): Promise<BranchAttendanceSetting> => {
    const response = await apiFetch(BRANCH_SETTINGS_ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(data)
    });
    const jsonData = await response.json();
    const createdSetting = branchAttendanceSettingApiSchema.parse(jsonData);

    revalidatePath('/admin/branch-settings'); 
    return createdSetting;
};

export const updateBranchAttendanceSetting = async (id: number, data: UpdateBranchAttendanceSettingRequest): Promise<BranchAttendanceSetting> => {
    const response = await apiFetch(`${BRANCH_SETTINGS_ENDPOINT}${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    const jsonData = await response.json();
    
    revalidatePath('/admin/branch-settings');
    revalidatePath(`/admin/branch-settings/${id}`); 

    return branchAttendanceSettingApiSchema.parse(jsonData);
};

export const deleteBranchAttendanceSetting = async (id: number): Promise<void> => {
    await apiFetch(`${BRANCH_SETTINGS_ENDPOINT}${id}/`, {
        method: 'DELETE',
    });

    revalidatePath('/admin/branch-settings');
};