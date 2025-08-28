// /lib/api/attendance.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '@/types/attendance';
import * as TLeave from '@/types/attendance';
import * as THoliday from '@/types/attendance';
import * as TEntitlement from '@/types/attendance';
import * as TReport from '@/types/attendance';

// ===================================================================
// GENERIC API HELPERS (Copied from inventory.ts for consistency)
// ===================================================================

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    try {
        const errorData = await response.json();
        if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
            errorMessage = Object.entries(errorData)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                .join('; ');
        } else {
            errorMessage = errorData?.detail || JSON.stringify(errorData);
        }
    } catch (e) { /* Fallback if the error response is not JSON */ }
    throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);

    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
        cache: 'no-store', // Important for data that changes often
    });

    if (!response.ok) return handleApiError(response);
    if (response.status === 204) return response;
    return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<PaginatedResponse<T>> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

async function fetchAllData<T>(endpoint: string, params?: URLSearchParams): Promise<T[]> {
    const response = await apiFetch(`${endpoint}?${params?.toString() || ''}`);
    return response.json();
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
    const response = await apiFetch(`${endpoint}${id}/`);
    return response.json();
}

async function createItem<Payload, Response>(endpoint: string, data: Payload, schema: z.ZodType<Payload>, path: string): Promise<Response> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    return response.json();
}

async function updateItem<Payload, Response>(endpoint: string, id: number, data: Payload, schema: z.ZodType<Payload>, path: string): Promise<Response> {
    const validatedData = schema.parse(data);
    const response = await apiFetch(`${endpoint}${id}/`, { method: 'PATCH', body: JSON.stringify(validatedData) });
    revalidatePath(path);
    revalidatePath(`${path}/${id}`);
    return response.json();
}

async function deleteItem(endpoint: string, id: number, path: string): Promise<void> {
    await apiFetch(`${endpoint}${id}/`, { method: 'DELETE' });
    revalidatePath(path);
}

// A specific helper for simple POST actions without a complex payload
async function postAction<Response>(endpoint: string, path?: string): Promise<Response> {
    const response = await apiFetch(endpoint, { method: 'POST' });
    if (path) revalidatePath(path);
    return response.json();
}


// ===================================================================
// USER ATTENDANCE ACTIONS (UserAttendanceViewSet)
// ===================================================================
const userAttendancePath = '/dashboard/attendance'; // Example revalidation path

export const getAttendanceStatus = async (): Promise<T.AttendanceStatusResponse> => {
    const response = await apiFetch('attendance/user/attendance/status/');
    return response.json();
};
export const clockIn = async (): Promise<T.Attendance> => postAction(`attendance/user/attendance/clock-in/`, userAttendancePath);
export const clockOut = async (): Promise<T.Attendance> => postAction(`attendance/user/attendance/clock-out/`, userAttendancePath);
export const startBreak = async (): Promise<{ message: string }> => postAction(`attendance/user/attendance/start-break/`, userAttendancePath);
export const endBreak = async (): Promise<{ message: string }> => postAction(`attendance/user/attendance/end-break/`, userAttendancePath);

// ===================================================================
// EMPLOYEE BALANCE (EmployeeBalanceViewSet)
// ===================================================================
export const getEmployeeBalances = async (): Promise<TLeave.CombinedBalanceResponse> => {
    const response = await apiFetch('attendance/user/balances/all/');
    return response.json();
};

// ===================================================================
// LEAVE & HOLIDAY REQUESTS (LeaveViewSet & HolidayViewSet)
// ===================================================================

// --- Leave Requests ---
const leaveRequestSchema = z.object({
    leave_type: z.enum(['Sick Leave', 'Annual Leave', 'Casual Leave', 'Unpaid Leave']),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
    reason: z.string().min(1, 'Reason is required'),
});
export type LeaveRequestPayload = z.infer<typeof leaveRequestSchema>;

export const getLeaveRequests = async (p?: URLSearchParams) => fetchPaginatedData<TLeave.Leave>('attendance/requests/leaves/', p);
export const getLeaveRequest = async (id: number) => fetchItemById<TLeave.Leave>('attendance/requests/leaves/', id);
export const createLeaveRequest = async (data: LeaveRequestPayload) => createItem('attendance/requests/leaves/', data, leaveRequestSchema, '/dashboard/leave/requests');
export const updateLeaveRequest = async (id: number, data: Partial<LeaveRequestPayload>) => updateItem('attendance/requests/leaves/', id, data, leaveRequestSchema.partial(), '/dashboard/leave/requests');
export const deleteLeaveRequest = async (id: number) => deleteItem('attendance/requests/leaves/', id, '/dashboard/leave/requests');

// --- Holiday Requests ---
const holidayRequestSchema = z.object({
    name: z.string().min(1, 'Holiday name is required'),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
    description: z.string().optional(),
    is_paid: z.boolean(),
});
export type HolidayRequestPayload = z.infer<typeof holidayRequestSchema>;

export const getHolidayRequests = async (p?: URLSearchParams) => fetchPaginatedData<THoliday.Holiday>('attendance/requests/holidays/', p);
export const getHolidayRequest = async (id: number) => fetchItemById<THoliday.Holiday>('attendance/requests/holidays/', id);
export const createHolidayRequest = async (data: HolidayRequestPayload) => createItem('attendance/requests/holidays/', data, holidayRequestSchema, '/dashboard/leave/requests');
export const updateHolidayRequest = async (id: number, data: Partial<HolidayRequestPayload>) => updateItem('attendance/requests/holidays/', id, data, holidayRequestSchema.partial(), '/dashboard/leave/requests');
export const deleteHolidayRequest = async (id: number) => deleteItem('attendance/requests/holidays/', id, '/dashboard/leave/requests');


// ===================================================================
// MANAGER APPROVALS (LeaveApprovalViewSet & HolidayApprovalViewSet)
// ===================================================================
const approvalActionSchema = z.object({
    action: z.enum(['approve', 'reject'])
});
export type ApprovalActionPayload = z.infer<typeof approvalActionSchema>;

export const getLeaveApprovals = async (p?: URLSearchParams) => fetchPaginatedData<TLeave.Leave>('attendance/approvals/leaves/', p);
export const setLeaveStatus = async (id: number, data: ApprovalActionPayload) => {
    const response = await apiFetch(`attendance/approvals/leaves/${id}/set-status/`, { method: 'PATCH', body: JSON.stringify(data) });
    revalidatePath('/dashboard/approvals/leaves');
    return response.json();
};

export const getHolidayApprovals = async (p?: URLSearchParams) => fetchPaginatedData<THoliday.Holiday>('attendance/approvals/holidays/', p);
export const setHolidayStatus = async (id: number, data: ApprovalActionPayload) => {
    const response = await apiFetch(`attendance/approvals/holidays/${id}/set-status/`, { method: 'PATCH', body: JSON.stringify(data) });
    revalidatePath('/dashboard/approvals/holidays');
    return response.json();
};

// ===================================================================
// ADMIN MANAGEMENT
// ===================================================================

// --- Admin: Entitlements (PaidLeaveViewSet) ---
const entitlementSchema = z.object({
    employee: z.number().int().positive(),
    year: z.number().int().min(2020),
    max_sick_leave: z.number().int().min(0),
    max_annual_leave: z.number().int().min(0),
    max_casual_leave: z.number().int().min(0),
    max_holiday_pay: z.number().int().min(0),
    max_public_holiday_pay: z.number().int().min(0),
    carry_over: z.number().int().min(0)
});
export type EntitlementPayload = z.infer<typeof entitlementSchema>;

export const getEntitlements = async (p?: URLSearchParams) => fetchPaginatedData<TEntitlement.PaidLeaveEntitlement>('attendance/admin/entitlements/', p);
export const getEntitlement = async (id: number) => fetchItemById<TEntitlement.PaidLeaveEntitlement>('attendance/admin/entitlements/', id);
export const createEntitlement = async (data: EntitlementPayload) => createItem('attendance/admin/entitlements/', data, entitlementSchema, '/dashboard/admin/entitlements');
export const updateEntitlement = async (id: number, data: Partial<EntitlementPayload>) => updateItem('attendance/admin/entitlements/', id, data, entitlementSchema.partial(), '/dashboard/admin/entitlements');
export const deleteEntitlement = async (id: number) => deleteItem('attendance/admin/entitlements/', id, '/dashboard/admin/entitlements');

// --- Admin: Global Holidays (GlobalHolidayViewSet) ---
const globalHolidaySchema = z.object({
    name: z.string().min(1),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    description: z.string().optional(),
    is_paid: z.boolean()
});
export type GlobalHolidayPayload = z.infer<typeof globalHolidaySchema>;

export const getGlobalHolidays = async () => fetchAllData<THoliday.GlobalHoliday>('attendance/admin/global-holidays/');
export const getGlobalHoliday = async (id: number) => fetchItemById<THoliday.GlobalHoliday>('attendance/admin/global-holidays/', id);
export const createGlobalHoliday = async (data: GlobalHolidayPayload) => createItem('attendance/admin/global-holidays/', data, globalHolidaySchema, '/dashboard/admin/holidays');
export const updateGlobalHoliday = async (id: number, data: Partial<GlobalHolidayPayload>) => updateItem('attendance/admin/global-holidays/', id, data, globalHolidaySchema.partial(), '/dashboard/admin/holidays');
export const deleteGlobalHoliday = async (id: number) => deleteItem('attendance/admin/global-holidays/', id, '/dashboard/admin/holidays');
export const getGlobalHolidayTotals = async (p?: URLSearchParams) => fetchAllData<THoliday.HolidayTotalsByYear | THoliday.HolidayTotalsOverall>('attendance/admin/global-holidays/totals/', p);

// --- Admin: Attendance Summaries ---
export const getEmployeeSummaries = async() => fetchAllData<T.AggregatedAttendance>('attendance/admin/employee-summaries/');
export const getEmployeeSummary = async(id: number) => fetchItemById<T.AggregatedAttendance>('attendance/admin/employee-summaries/', id);

// --- Admin: Attendance Reports ---
export const generateAttendanceReport = async(p: URLSearchParams) => fetchAllData<TReport.EmployeeAttendanceReport>('attendance/reports/attendance/', p);