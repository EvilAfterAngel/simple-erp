// app/attendance/actions/attendanceActions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import {
    Attendance,
    attendanceApiSchema,
    paginatedAttendanceSchema,
    PaidLeave,
    paidLeaveApiSchema,
    paginatedPaidLeaveSchema,
    CreatePaidLeaveRequest,
    UpdatePaidLeaveRequest,
    Leave,
    leaveApiSchema,
    paginatedLeaveSchema,
    CreateLeaveRequest,
    UpdateLeaveRequest,
    Holiday,
    holidayApiSchema,
    paginatedHolidaySchema,
    CreateHolidayRequest,
    UpdateHolidayRequest,
    GlobalHoliday,
    globalHolidayApiSchema,
    paginatedGlobalHolidaySchema,
    CreateGlobalHolidayRequest,
    UpdateGlobalHolidayRequest,
    EmployeeSchedule,
    employeeScheduleApiSchema,
    paginatedEmployeeScheduleSchema,
    CreateEmployeeScheduleRequest,
    UpdateEmployeeScheduleRequest,
    KioskDevice,
    kioskDeviceApiSchema,
    paginatedKioskDeviceSchema,
    CreateKioskDeviceRequest,
    UpdateKioskDeviceRequest,
    AttendanceStatusResponse,
    AllBalancesResponse,
    AttendanceReportData,
    LeaveStatus,
    LeaveType,
    PaginatedResponse,
} from '../types/attendanceTypes'; // Adjust path as needed

// ===================================================================
// GENERIC API HELPERS (You can move these to a shared lib file)
// ===================================================================

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

async function handleApiError(response: Response): Promise<never> {
    // This function is perfect as-is from your category example.
    // No changes needed.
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
        // Fallback if error response is not JSON
    }
    console.error("API Error:", errorMessage, { response, errorData });
    throw new Error(errorMessage);
}

async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    // This function is perfect as-is. It handles auth correctly.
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

// ===================================================================
// ATTENDANCE-SPECIFIC API ACTIONS
// ===================================================================

// --- User Attendance Actions (Clock-in, Clock-out, etc.) ---
const USER_ATTENDANCE_ENDPOINT = 'attendance/user/attendance/';

export const getAttendanceStatus = async (): Promise<AttendanceStatusResponse> => {
    const response = await apiFetch(`${USER_ATTENDANCE_ENDPOINT}status/`);
    return await response.json();
};

export const clockIn = async (): Promise<Attendance> => {
    const response = await apiFetch(`${USER_ATTENDANCE_ENDPOINT}clock-in/`, { method: 'POST' });
    const jsonData = await response.json();
    return attendanceApiSchema.parse(jsonData);
};

export const clockOut = async (): Promise<Attendance> => {
    const response = await apiFetch(`${USER_ATTENDANCE_ENDPOINT}clock-out/`, { method: 'POST' });
    const jsonData = await response.json();
    return attendanceApiSchema.parse(jsonData);
};

export const startBreak = async (): Promise<{ message: string }> => {
    const response = await apiFetch(`${USER_ATTENDANCE_ENDPOINT}start-break/`, { method: 'POST' });
    return await response.json();
};

export const endBreak = async (): Promise<{ message: string }> => {
    const response = await apiFetch(`${USER_ATTENDANCE_ENDPOINT}end-break/`, { method: 'POST' });
    return await response.json();
};

// --- Employee Balance Actions ---
const EMPLOYEE_BALANCE_ENDPOINT = 'attendance/user/balances/';

export const getAllBalances = async (): Promise<AllBalancesResponse> => {
    const response = await apiFetch(`${EMPLOYEE_BALANCE_ENDPOINT}all/`);
    return await response.json(); // Assuming the type matches AllBalancesResponse
};

// --- Leave Request Actions ---
const LEAVE_REQUEST_ENDPOINT = 'attendance/requests/leaves/';

export const createLeaveRequest = async (data: CreateLeaveRequest): Promise<Leave> => {
    const response = await apiFetch(LEAVE_REQUEST_ENDPOINT, { method: 'POST', body: JSON.stringify(data) });
    const jsonData = await response.json();
    revalidatePath('/leave-requests');
    return leaveApiSchema.parse(jsonData);
};

export const getLeaveRequests = async (params?: {
    page?: number;
    page_size?: number;
    status?: LeaveStatus;
    leave_type?: LeaveType;
    start_date?: string;
    end_date?: string;
}): Promise<PaginatedResponse<Leave>> => {
    const url = new URL(LEAVE_REQUEST_ENDPOINT, API_BASE_URL);
    
    if (params) {
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined) {
                url.searchParams.append(key, value.toString());
            }
        });
    }

    const response = await apiFetch(url.toString());
    const jsonData = await response.json();
    return paginatedLeaveSchema.parse(jsonData);
};

export const getLeaveRequestById = async (id: number): Promise<Leave> => {
    const response = await apiFetch(`${LEAVE_REQUEST_ENDPOINT}${id}/`);
    const jsonData = await response.json();
    return leaveApiSchema.parse(jsonData);
};

export const updateLeaveRequest = async (id: number, data: UpdateLeaveRequest): Promise<Leave> => {
    const response = await apiFetch(`${LEAVE_REQUEST_ENDPOINT}${id}/`, { 
        method: 'PATCH', 
        body: JSON.stringify(data) 
    });
    const jsonData = await response.json();
    revalidatePath('/leave-requests');
    revalidatePath(`/leave-requests/${id}`);
    return leaveApiSchema.parse(jsonData);
};

export const deleteLeaveRequest = async (id: number): Promise<void> => {
    await apiFetch(`${LEAVE_REQUEST_ENDPOINT}${id}/`, { 
        method: 'DELETE' 
    });
    revalidatePath('/leave-requests');
    revalidatePath(`/leave-requests/${id}`);
};

export const getMyLeaveRequests = async (params?: {
    page?: number;
    page_size?: number;
    status?: LeaveStatus;
    leave_type?: LeaveType;
    start_date?: string;
    end_date?: string;
}): Promise<PaginatedResponse<Leave>> => {
    // OLD and INCORRECT: const url = new URL('attendance/user/leaves/', API_BASE_URL);
    const url = new URL(LEAVE_REQUEST_ENDPOINT, API_BASE_URL); // CORRECTED
    
    if (params) {
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined) {
                url.searchParams.append(key, value.toString());
            }
        });
    }

    const response = await apiFetch(url.toString());
    const jsonData = await response.json();
    return paginatedLeaveSchema.parse(jsonData);
};


// --- Manager Approval Actions ---
const LEAVE_APPROVAL_ENDPOINT = 'attendance/approvals/leaves/';
const HOLIDAY_APPROVAL_ENDPOINT = 'attendance/approvals/holidays/';

// Leave Approval Actions
export const getPendingLeaveRequests = async (params?: {
    page?: number;
    page_size?: number;
    leave_type?: LeaveType;
    start_date?: string;
    end_date?: string;
}): Promise<PaginatedResponse<Leave>> => {
    const url = new URL(LEAVE_APPROVAL_ENDPOINT, API_BASE_URL);
    url.searchParams.append('status', 'Pending');
    
    if (params) {
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && key !== 'status') {
                url.searchParams.append(key, value.toString());
            }
        });
    }

    const response = await apiFetch(url.toString());
    const jsonData = await response.json();
    return paginatedLeaveSchema.parse(jsonData);
};

export const getAllLeaveRequestsForApproval = async (params?: {
    page?: number;
    page_size?: number;
    status?: LeaveStatus;
    leave_type?: LeaveType;
    start_date?: string;
    end_date?: string;
    employee?: number;
}): Promise<PaginatedResponse<Leave>> => {
    const url = new URL(LEAVE_APPROVAL_ENDPOINT, API_BASE_URL);
    
    if (params) {
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined) {
                url.searchParams.append(key, value.toString());
            }
        });
    }

    const response = await apiFetch(url.toString());
    const jsonData = await response.json();
    return paginatedLeaveSchema.parse(jsonData);
};

export const setLeaveStatus = async (leaveId: number, action: 'approve' | 'reject', notes?: string): Promise<Leave> => {
    const formattedEndpoint = ensureTrailingSlash(LEAVE_APPROVAL_ENDPOINT);
    const response = await apiFetch(`${formattedEndpoint}${leaveId}/set-status/`, {
        method: 'PATCH',
        body: JSON.stringify({ 
            action,
            notes: notes || '' 
        }),
    });
    const jsonData = await response.json();
    revalidatePath('/approvals/leaves');
    revalidatePath('/dashboard'); // Revalidate dashboard for stats updates
    return leaveApiSchema.parse(jsonData);
};

export const bulkSetLeaveStatus = async (leaveIds: number[], action: 'approve' | 'reject', notes?: string): Promise<{success: number, failures: number[]}> => {
    const formattedEndpoint = ensureTrailingSlash(LEAVE_APPROVAL_ENDPOINT);
    const response = await apiFetch(`${formattedEndpoint}bulk-set-status/`, {
        method: 'POST',
        body: JSON.stringify({ 
            leave_ids: leaveIds,
            action,
            notes: notes || '' 
        }),
    });
    const jsonData = await response.json();
    revalidatePath('/approvals/leaves');
    revalidatePath('/dashboard');
    return jsonData;
};

// Holiday Approval Actions
export const getPendingHolidayRequests = async (params?: {
    page?: number;
    page_size?: number;
    start_date?: string;
    end_date?: string;
}): Promise<PaginatedResponse<Holiday>> => {
    const url = new URL(HOLIDAY_APPROVAL_ENDPOINT, API_BASE_URL);
    url.searchParams.append('status', 'Pending');
    
    if (params) {
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && key !== 'status') {
                url.searchParams.append(key, value.toString());
            }
        });
    }

    const response = await apiFetch(url.toString());
    const jsonData = await response.json();
    return paginatedHolidaySchema.parse(jsonData);
};

export const getAllHolidayRequestsForApproval = async (params?: {
    page?: number;
    page_size?: number;
    status?: LeaveStatus;
    start_date?: string;
    end_date?: string;
    user?: number;
}): Promise<PaginatedResponse<Holiday>> => {
    const url = new URL(HOLIDAY_APPROVAL_ENDPOINT, API_BASE_URL);
    
    if (params) {
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined) {
                url.searchParams.append(key, value.toString());
            }
        });
    }

    const response = await apiFetch(url.toString());
    const jsonData = await response.json();
    return paginatedHolidaySchema.parse(jsonData);
};

export const setHolidayStatus = async (holidayId: number, action: 'approve' | 'reject', notes?: string): Promise<Holiday> => {
    const formattedEndpoint = ensureTrailingSlash(HOLIDAY_APPROVAL_ENDPOINT);
    const response = await apiFetch(`${formattedEndpoint}${holidayId}/set-status/`, {
        method: 'PATCH',
        body: JSON.stringify({ 
            action,
            notes: notes || '' 
        }),
    });
    const jsonData = await response.json();
    revalidatePath('/approvals/holidays');
    revalidatePath('/dashboard');
    return holidayApiSchema.parse(jsonData);
};

export const bulkSetHolidayStatus = async (holidayIds: number[], action: 'approve' | 'reject', notes?: string): Promise<{success: number, failures: number[]}> => {
    const formattedEndpoint = ensureTrailingSlash(HOLIDAY_APPROVAL_ENDPOINT);
    const response = await apiFetch(`${formattedEndpoint}bulk-set-status/`, {
        method: 'POST',
        body: JSON.stringify({ 
            holiday_ids: holidayIds,
            action,
            notes: notes || '' 
        }),
    });
    const jsonData = await response.json();
    revalidatePath('/approvals/holidays');
    revalidatePath('/dashboard');
    return jsonData;
};

// Approval Statistics
export const getApprovalStatistics = async (): Promise<{
    pending_leaves: number;
    pending_holidays: number;
    total_approvals_today: number;
    approval_rate: number;
}> => {
    const response = await apiFetch('attendance/approvals/statistics/');
    return await response.json();
};

// Optional: Get approval history for audit purposes
export const getApprovalHistory = async (params?: {
    page?: number;
    page_size?: number;
    type?: 'leave' | 'holiday';
    start_date?: string;
    end_date?: string;
    approved_by?: number;
}): Promise<PaginatedResponse<any>> => {
    const url = new URL('attendance/approvals/history/', API_BASE_URL);
    
    if (params) {
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined) {
                url.searchParams.append(key, value.toString());
            }
        });
    }

    const response = await apiFetch(url.toString());
    return await response.json();
};

// --- Admin Schedule Management ---
const SCHEDULE_ENDPOINT = 'attendance/admin/employee-schedules/';

export const createEmployeeSchedule = async (data: CreateEmployeeScheduleRequest): Promise<EmployeeSchedule> => {
    const response = await apiFetch(SCHEDULE_ENDPOINT, { method: 'POST', body: JSON.stringify(data) });
    const jsonData = await response.json();
    revalidatePath('/admin/schedules');
    return employeeScheduleApiSchema.parse(jsonData);
};

export const getEmployeeSchedules = async (employeeId: number): Promise<EmployeeSchedule[]> => {
    const response = await apiFetch(`${SCHEDULE_ENDPOINT}?employee=${employeeId}`);
    const jsonData = await response.json();
    // Assuming it's a paginated response, otherwise use z.array()
    const parsedData = paginatedEmployeeScheduleSchema.parse(jsonData);
    return parsedData.results;
};

export const updateEmployeeSchedule = async (scheduleId: number, data: UpdateEmployeeScheduleRequest): Promise<EmployeeSchedule> => {
    const formattedEndpoint = ensureTrailingSlash(SCHEDULE_ENDPOINT);
    const response = await apiFetch(`${formattedEndpoint}${scheduleId}/`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    const jsonData = await response.json();
    revalidatePath('/admin/schedules');
    return employeeScheduleApiSchema.parse(jsonData);
};

export const deleteEmployeeSchedule = async (scheduleId: number): Promise<void> => {
    const formattedEndpoint = ensureTrailingSlash(SCHEDULE_ENDPOINT);
    await apiFetch(`${formattedEndpoint}${scheduleId}/`, { method: 'DELETE' });
    revalidatePath('/admin/schedules');
};


// --- Admin Kiosk Management ---
const KIOSK_ENDPOINT = 'attendance/admin/kiosks/';

// Special function to get a newly created kiosk's secret key
export const createKioskDevice = async (data: CreateKioskDeviceRequest): Promise<KioskDevice & { secret_key: string }> => {
    const response = await apiFetch(KIOSK_ENDPOINT, { 
        method: 'POST', 
        body: JSON.stringify(data) 
    });
    const jsonData = await response.json();
    revalidatePath('/admin/kiosks');
    // Note: We expect the secret_key only on creation.
    return kioskDeviceApiSchema.extend({ secret_key: z.string() }).parse(jsonData);
};

export const getKioskDevices = async (params?: {
    page?: number;
    page_size?: number;
    branch?: number;
    is_active?: boolean;
}): Promise<PaginatedResponse<KioskDevice>> => {
    const url = new URL(KIOSK_ENDPOINT, API_BASE_URL);
    
    if (params) {
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined) {
                url.searchParams.append(key, value.toString());
            }
        });
    }

    const response = await apiFetch(url.toString());
    const jsonData = await response.json();
    return paginatedKioskDeviceSchema.parse(jsonData);
};

export const getKioskDeviceById = async (id: number): Promise<KioskDevice> => {
    const response = await apiFetch(`${KIOSK_ENDPOINT}${id}/`);
    const jsonData = await response.json();
    return kioskDeviceApiSchema.parse(jsonData);
};

export const updateKioskDevice = async (id: number, data: UpdateKioskDeviceRequest): Promise<KioskDevice> => {
    const response = await apiFetch(`${KIOSK_ENDPOINT}${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(data)
    });
    const jsonData = await response.json();
    revalidatePath('/admin/kiosks');
    revalidatePath(`/admin/kiosks/${id}`);
    return kioskDeviceApiSchema.parse(jsonData);
};

export const deleteKioskDevice = async (id: number): Promise<void> => {
    await apiFetch(`${KIOSK_ENDPOINT}${id}/`, {
        method: 'DELETE'
    });
    revalidatePath('/admin/kiosks');
};

// Optional: Regenerate API keys for a kiosk
export const regenerateKioskKeys = async (id: number): Promise<{
    api_key: string;
    secret_key: string;
    message: string;
}> => {
    const response = await apiFetch(`${KIOSK_ENDPOINT}${id}/regenerate-keys/`, {
        method: 'POST'
    });
    const jsonData = await response.json();
    revalidatePath('/admin/kiosks');
    revalidatePath(`/admin/kiosks/${id}`);
    return jsonData;
};

// Optional: Get kiosk usage statistics
export const getKioskUsageStats = async (id: number, params?: {
    start_date?: string;
    end_date?: string;
}): Promise<{
    total_check_ins: number;
    total_check_outs: number;
    average_daily_usage: number;
    last_used: string | null;
}> => {
    const url = new URL(`${KIOSK_ENDPOINT}${id}/usage-stats/`, API_BASE_URL);
    
    if (params) {
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined) {
                url.searchParams.append(key, value);
            }
        });
    }

    const response = await apiFetch(url.toString());
    return await response.json();
};

// Optional: Bulk update kiosk status
export const bulkUpdateKioskStatus = async (ids: number[], is_active: boolean): Promise<{
    updated_count: number;
    failed_ids: number[];
}> => {
    const response = await apiFetch(`${KIOSK_ENDPOINT}bulk-update-status/`, {
        method: 'POST',
        body: JSON.stringify({
            kiosk_ids: ids,
            is_active
        })
    });
    const jsonData = await response.json();
    revalidatePath('/admin/kiosks');
    return jsonData;
};

// --- Report Generation ---
const REPORT_ENDPOINT = 'attendance/reports/attendance/';

export const getAttendanceReport = async (params: { start_date: string; end_date: string; employee_id?: number }): Promise<AttendanceReportData[]> => {
    const query = new URLSearchParams(params as any).toString();
    const response = await apiFetch(`${REPORT_ENDPOINT}?${query}`);
    return await response.json(); // Assuming the type matches AttendanceReportData[]
};

