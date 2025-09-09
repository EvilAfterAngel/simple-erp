'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import {
    Employee,
    PaginatedEmployeeResponse,
    paginatedEmployeeSchema,
    employeeSchema,
    CreateEmployeeScheduleRequest,
    EmployeeSchedule,
    EmployeeScheduleListFilter,
    UpdateEmployeeScheduleRequest,
    PaginatedEmployeeScheduleResponse,
    employeeScheduleApiSchema,
    paginatedEmployeeScheduleSchema,
    createEmployeeScheduleRequestSchema,
    updateEmployeeScheduleRequestSchema,
    DayOfWeek,
} from '../types/EmployeeScheduleTypes';

// --- Constants ---
const EMPLOYEES_ENDPOINT = 'attendance/employees/';
const ADMIN_EMPLOYEE_SCHEDULES_ENDPOINT = 'attendance/admin/employee-schedules/';

// FIX: Corrected the path. The DRF router combines the app name ('attendance')
// and the registered path ('employee-schedules'), so it should not be duplicated.
const MANAGER_EMPLOYEE_SCHEDULES_ENDPOINT = 'attendance/attendance/employee-schedules/';


// --- Helper Functions (Unchanged) ---
async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    try {
        const errorData = await response.json();
        if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
            errorMessage = Object.entries(errorData)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                .join('; ');
        } else if (errorData?.detail) {
            errorMessage = errorData.detail;
        } else if (typeof errorData === 'string') {
            errorMessage = errorData;
        }
    } catch (e) {
        console.warn("Could not parse error response JSON:", e);
    }
    console.error("API Error:", errorMessage);
    throw new Error(errorMessage);
}

async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers as Record<string, string>);
    headers.set('Authorization', `Bearer ${accessToken}`);

    const existingContentType = headers.get('Content-Type');
    if (!(options.body instanceof FormData) && !existingContentType) {
        headers.set('Content-Type', 'application/json');
    }

    const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url.startsWith('/') ? url.slice(1) : url}`;
    
    const response = await fetch(fullUrl, { ...options, headers, cache: 'no-store' });

    if (!response.ok) {
        await handleApiError(response);
    }
    return response;
}

const buildQueryParams = (params: Record<string, string | number | undefined | null | boolean>) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            queryParams.set(key, String(value));
        }
    });
    return queryParams.toString();
};
// --- End of Helper Functions ---


// =================================================================================
// EMPLOYEE ACTIONS
// =================================================================================

export const getEmployees = async ({
    page = 1,
    pageSize = 10,
    search,
    ordering,
}: {
    page?: number;
    pageSize?: number;
    search?: string;
    ordering?: string;
} = {}): Promise<PaginatedEmployeeResponse> => {
    const params = { page, page_size: pageSize, search, ordering };
    const queryString = buildQueryParams(params);
    const endpoint = `${EMPLOYEES_ENDPOINT}${queryString ? '?' + queryString : ''}`;

    const response = await apiFetch(endpoint);
    const jsonData = await response.json();

    return paginatedEmployeeSchema.parse(jsonData);
};

// FIX: This function was logically incorrect. It was calling the schedule endpoint
// to get an employee. It should call the employee endpoint with the specific ID.
// NOTE: This assumes your EmployeeViewSet supports retrieving a single item (a detail view),
// which is standard for a ModelViewSet. If it's a list-only view, you would filter instead.
export const getEmployeeById = async (id: number): Promise<Employee> => {
    // Call the correct endpoint for fetching a single employee
    const endpoint = `${EMPLOYEES_ENDPOINT}${id}/`;
    const response = await apiFetch(endpoint);
    const jsonData = await response.json();

    // The 'employeeSchema' will validate the single employee object
    return employeeSchema.parse(jsonData);
};


// =================================================================================
// EMPLOYEE SCHEDULE ACTIONS
// =================================================================================

// --- Fetching Schedules ---

export const getEmployeeSchedules = async (
    filters: EmployeeScheduleListFilter = {},
    page: number = 1,
    pageSize: number = 10
): Promise<PaginatedEmployeeScheduleResponse> => {
    const params = { ...filters, page, page_size: pageSize };
    const queryString = buildQueryParams(params);
    const endpoint = `${MANAGER_EMPLOYEE_SCHEDULES_ENDPOINT}${queryString ? '?' + queryString : ''}`;

    const response = await apiFetch(endpoint);
    const jsonData = await response.json();

    return paginatedEmployeeScheduleSchema.parse(jsonData);
};

export const getEmployeeScheduleById = async (id: number): Promise<EmployeeSchedule> => {
    const endpoint = `${ADMIN_EMPLOYEE_SCHEDULES_ENDPOINT}${id}/`;
    const response = await apiFetch(endpoint);
    const jsonData = await response.json();

    return employeeScheduleApiSchema.parse(jsonData);
};

// --- Creating Schedules (No changes needed, logic is correct) ---

export const createEmployeeSchedule = async (data: CreateEmployeeScheduleRequest): Promise<EmployeeSchedule> => {
    const validatedData = createEmployeeScheduleRequestSchema.parse(data);
    const endpoint = ADMIN_EMPLOYEE_SCHEDULES_ENDPOINT;

    const response = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(validatedData)
    });
    const createdSchedule = employeeScheduleApiSchema.parse(await response.json());

    revalidatePath('/schedules');
    revalidatePath('/admin/schedules');
    revalidatePath('/employees');
    
    return createdSchedule;
};

// --- Updating Schedules (No changes needed, logic is correct) ---

export const updateEmployeeSchedule = async (id: number, data: UpdateEmployeeScheduleRequest): Promise<EmployeeSchedule> => {
    const validatedData = updateEmployeeScheduleRequestSchema.parse(data);
    const endpoint = `${ADMIN_EMPLOYEE_SCHEDULES_ENDPOINT}${id}/`;
    
    const response = await apiFetch(endpoint, {
        method: 'PATCH',
        body: JSON.stringify(validatedData),
    });
    const updatedSchedule = employeeScheduleApiSchema.parse(await response.json());

    revalidatePath('/schedules');
    revalidatePath('/admin/schedules');
    revalidatePath(`/admin/schedules/${id}`);
    revalidatePath(`/employees`);

    return updatedSchedule;
};

// --- Deleting Schedules (No changes needed, logic is correct) ---

export const deleteEmployeeSchedule = async (id: number): Promise<void> => {
    const endpoint = `${ADMIN_EMPLOYEE_SCHEDULES_ENDPOINT}${id}/`;
    
    await apiFetch(endpoint, {
        method: 'DELETE',
    });

    revalidatePath('/schedules');
    revalidatePath('/admin/schedules');
    revalidatePath('/employees');
};