// app\HR-Department\actions\kioskActions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { Attendance,AttendanceReport,AttendanceReportFilters,EmployeeSchedule,EmployeeSummary,Holiday,Leave,ManagerHolidayRequestFilters,ManagerLeaveRequestFilters,PaginatedResponse,
    SetApprovalStatusRequest,ApprovalStatistics,paginatedAttendanceReportSchema,paginatedAttendanceSchema,paginatedEmployeeScheduleSchema,paginatedEmployeeSummarySchema,paginatedHolidaySchema,
    paginatedLeaveSchema,holidayApiSchema,leaveApiSchema,AttendanceFromAPI,attendanceApiSchema,paginatedPaidLeaveSchema,paidLeaveApiSchema,paginatedGlobalHolidaySchema,globalHolidayApiSchema,
    employeeScheduleApiSchema,PaidLeave,GlobalHoliday,CreateLeaveRequest,LeaveStatus,LeaveType,} from '../types/AttendanceTypes';
import { BackfillReportsRequest, BulkUpdateKioskStatusRequest, CreateAttendanceRecordRequest, CreateEmployeeScheduleRequest, CreateGlobalHolidayRequest, CreateKioskDeviceRequest, CreatePaidLeaveRequest, KioskDevice, kioskDeviceApiSchema, KioskDeviceOnCreateResponse, kioskDeviceOnCreateSchema, KioskKeyRegenerationResponse, paginatedKioskDeviceSchema, UpdateAttendanceRecordRequest, UpdateEmployeeScheduleRequest, UpdateGlobalHolidayRequest, UpdateKioskDeviceRequest, UpdatePaidLeaveRequest } from '../types/AdminattendanceTypes';

import { ensureTrailingSlash } from '@/lib/utils/apiutils';





// ===================================================================
// MANAGER & ADMIN SHARED ACTIONS
// ===================================================================

// --- Leave & Holiday Approval Workflow ---
const LEAVE_APPROVAL_ENDPOINT = 'attendance/approvals/leaves/';
const HOLIDAY_APPROVAL_ENDPOINT = 'attendance/approvals/holidays/';

export const getLeaveRequestsForApproval = async (filters: ManagerLeaveRequestFilters): Promise<PaginatedResponse<Leave>> => {
    const url = buildUrlWithParams(LEAVE_APPROVAL_ENDPOINT, filters);
    const response = await apiFetch(url);
    return paginatedLeaveSchema.parse(await response.json());
};

export const setLeaveRequestStatus = async (leaveId: number, data: SetApprovalStatusRequest): Promise<Leave> => {
    const response = await apiFetch(`${LEAVE_APPROVAL_ENDPOINT}${leaveId}/set-status/`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    revalidatePath('/manager/approvals');
    return leaveApiSchema.parse(await response.json());
};

export const getHolidayRequestsForApproval = async (filters: ManagerHolidayRequestFilters): Promise<PaginatedResponse<Holiday>> => {
    const url = buildUrlWithParams(HOLIDAY_APPROVAL_ENDPOINT, filters);
    const response = await apiFetch(url);
    return paginatedHolidaySchema.parse(await response.json());
};

export const setHolidayRequestStatus = async (holidayId: number, data: SetApprovalStatusRequest): Promise<Holiday> => {
    const response = await apiFetch(`${HOLIDAY_APPROVAL_ENDPOINT}${holidayId}/set-status/`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
    revalidatePath('/manager/approvals');
    return holidayApiSchema.parse(await response.json());
};

// --- History & Record Viewing ---
const ATTENDANCE_RECORDS_ENDPOINT = 'attendance/attendance-records/';
const HOLIDAY_REQUESTS_ENDPOINT = 'attendance/requests/holidays/';
const LEAVE_REQUEST_ENDPOINT = 'attendance/requests/leaves/';
// CORRECTED CONSTANT BELOW
const EMPLOYEE_SCHEDULE_LIST_ENDPOINT = 'attendance/employee-schedules/';

export const getAttendanceRecords = async (filters: { 
    employee?: number; 
    timestamp__date__gte?: string; 
    timestamp__date__lte?: string; 
    page?: number;
    page_size?: number;
}): Promise<PaginatedResponse<Attendance>> => {
    const url = buildUrlWithParams(ATTENDANCE_RECORDS_ENDPOINT, filters);
    const response = await apiFetch(url);
    const jsonData = await response.json();
    const parsedData = paginatedAttendanceSchema.parse(jsonData);
    const transformedResults = parsedData.results.map(transformAttendanceApiToUi);
    return {
        ...parsedData,
        results: transformedResults,
    };
};

export const getLeaveRequestHistory = async (filters: ManagerLeaveRequestFilters): Promise<PaginatedResponse<Leave>> => {
    const url = buildUrlWithParams(LEAVE_REQUEST_ENDPOINT, filters);
    const response = await apiFetch(url);
    return paginatedLeaveSchema.parse(await response.json());
};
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

export const getHolidayRequestHistory = async (filters: ManagerHolidayRequestFilters): Promise<PaginatedResponse<Holiday>> => {
    const url = buildUrlWithParams(HOLIDAY_REQUESTS_ENDPOINT, filters);
    const response = await apiFetch(url);
    return paginatedHolidaySchema.parse(await response.json());
};

export const getEmployeeSchedulesList = async (filters: { 
    employee?: number; 
    page?: number; 
    page_size?: number;
}): Promise<PaginatedResponse<EmployeeSchedule>> => {
    const url = buildUrlWithParams(EMPLOYEE_SCHEDULE_LIST_ENDPOINT, filters);
    const response = await apiFetch(url);
    return paginatedEmployeeScheduleSchema.parse(await response.json());
};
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

// --- Reporting & Statistics ---
const ATTENDANCE_REPORT_ENDPOINT = 'attendance/reports/attendance/';
const EMPLOYEE_SUMMARY_ENDPOINT = 'attendance/admin/employee-summaries/';
const APPROVAL_STATS_ENDPOINT = 'attendance/approvals/leaves/statistics/';

export const getAttendanceReports = async (filters: AttendanceReportFilters): Promise<PaginatedResponse<AttendanceReport>> => {
    const url = buildUrlWithParams(ATTENDANCE_REPORT_ENDPOINT, filters);
    const response = await apiFetch(url);
    return paginatedAttendanceReportSchema.parse(await response.json());
};

export const getEmployeeSummaries = async (filters: {
    page?: number;
    page_size?: number;
}): Promise<PaginatedResponse<EmployeeSummary>> => {
    const url = buildUrlWithParams(EMPLOYEE_SUMMARY_ENDPOINT, filters);
    const response = await apiFetch(url);
    const jsonData = await response.json();

    // 1. Validate the raw API data
    const parsedData = paginatedEmployeeSummarySchema.parse(jsonData);

    // 2. Transform the results, including the top-level summary properties
    const transformedResults = parsedData.results.map(summary => ({
        // Map the parent object's properties to camelCase for consistency
        id: summary.id,
        empId: summary.emp_id,
        email: summary.email,
        branchName: summary.branch_name,
        totalHours: summary.total_hours,
        overtimeHours: summary.overtime_hours,
        attendanceRecordCount: summary.attendance_record_count,
        // And transform the nested attendances array
        attendances: summary.attendances.map(transformAttendanceApiToUi),
    }));
    
    // 3. Return the paginated response with the fully transformed data
    return {
        ...parsedData,
        results: transformedResults,
    };
};

export const getApprovalStatistics = async (): Promise<ApprovalStatistics> => {
    const response = await apiFetch(APPROVAL_STATS_ENDPOINT);
    return await response.json();
};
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

// --- Full Attendance Record Management (CUD Operations) ---

export const createAttendanceRecord = async (data: CreateAttendanceRecordRequest): Promise<Attendance> => {
    const response = await apiFetch(ATTENDANCE_RECORDS_ENDPOINT, { method: 'POST', body: JSON.stringify(data) });
    revalidatePath('/attendance-records');
    
    // CORRECTED: Parse the raw data, then transform it to the UI model
    const parsedData = attendanceApiSchema.parse(await response.json());
    return transformAttendanceApiToUi(parsedData);
};

export const updateAttendanceRecord = async (id: number, data: UpdateAttendanceRecordRequest): Promise<Attendance> => {
    const response = await apiFetch(`${ATTENDANCE_RECORDS_ENDPOINT}${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
    revalidatePath('/attendance-records');
    revalidatePath(`/attendance-records/${id}`);

    // CORRECTED: Parse the raw data, then transform it to the UI model
    const parsedData = attendanceApiSchema.parse(await response.json());
    return transformAttendanceApiToUi(parsedData);
};

export const deleteAttendanceRecord = async (id: number): Promise<void> => {
    await apiFetch(`${ATTENDANCE_RECORDS_ENDPOINT}${id}/`, { method: 'DELETE' });
    revalidatePath('/attendance-records');
};


// --- Paid Leave Entitlement Management ---
const PAID_LEAVE_ENDPOINT = 'attendance/admin/entitlements/';

export const getPaidLeaveEntitlements = async (filters: { employee?: number; year?: number; page?: number; page_size?: number; }): Promise<PaginatedResponse<PaidLeave>> => {
    const url = buildUrlWithParams(PAID_LEAVE_ENDPOINT, filters);
    const response = await apiFetch(url);
    return paginatedPaidLeaveSchema.parse(await response.json());
};

export const createPaidLeaveEntitlement = async (data: CreatePaidLeaveRequest): Promise<PaidLeave> => {
    const response = await apiFetch(PAID_LEAVE_ENDPOINT, { method: 'POST', body: JSON.stringify(data) });
    revalidatePath('/admin/entitlements');
    return paidLeaveApiSchema.parse(await response.json());
};

export const updatePaidLeaveEntitlement = async (id: number, data: UpdatePaidLeaveRequest): Promise<PaidLeave> => {
    const response = await apiFetch(`${PAID_LEAVE_ENDPOINT}${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
    revalidatePath('/admin/entitlements');
    revalidatePath(`/admin/entitlements/${id}`);
    return paidLeaveApiSchema.parse(await response.json());
};

export const deletePaidLeaveEntitlement = async (id: number): Promise<void> => {
    await apiFetch(`${PAID_LEAVE_ENDPOINT}${id}/`, { method: 'DELETE' });
    revalidatePath('/admin/entitlements');
};

// --- Global Holiday Management ---
const GLOBAL_HOLIDAY_ENDPOINT = 'attendance/admin/global-holidays/';

export const getGlobalHolidays = async (filters: { page?: number; page_size?: number; }): Promise<PaginatedResponse<GlobalHoliday>> => {
    const url = buildUrlWithParams(GLOBAL_HOLIDAY_ENDPOINT, filters);
    const response = await apiFetch(url);
    return paginatedGlobalHolidaySchema.parse(await response.json());
};

export const createGlobalHoliday = async (data: CreateGlobalHolidayRequest): Promise<GlobalHoliday> => {
    const response = await apiFetch(GLOBAL_HOLIDAY_ENDPOINT, { method: 'POST', body: JSON.stringify(data) });
    revalidatePath('/admin/global-holidays');
    return globalHolidayApiSchema.parse(await response.json());
};

export const updateGlobalHoliday = async (id: number, data: UpdateGlobalHolidayRequest): Promise<GlobalHoliday> => {
    const response = await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
    revalidatePath('/admin/global-holidays');
    revalidatePath(`/admin/global-holidays/${id}`);
    return globalHolidayApiSchema.parse(await response.json());
};

export const deleteGlobalHoliday = async (id: number): Promise<void> => {
    await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}${id}/`, { method: 'DELETE' });
    revalidatePath('/admin/global-holidays');
};

// --- Employee Schedule Management (CRUD) ---
const EMPLOYEE_SCHEDULE_ENDPOINT = 'attendance/admin/employee-schedules/';

export const getEmployeeSchedules = async (filters: { employee?: number; page?: number; page_size?: number; }): Promise<PaginatedResponse<EmployeeSchedule>> => {
    const url = buildUrlWithParams(EMPLOYEE_SCHEDULE_ENDPOINT, filters);
    const response = await apiFetch(url);
    return paginatedEmployeeScheduleSchema.parse(await response.json());
};

export const createEmployeeSchedule = async (data: CreateEmployeeScheduleRequest): Promise<EmployeeSchedule> => {
    const response = await apiFetch(EMPLOYEE_SCHEDULE_ENDPOINT, { method: 'POST', body: JSON.stringify(data) });
    revalidatePath('/admin/schedules');
    return employeeScheduleApiSchema.parse(await response.json());
};

export const updateEmployeeSchedule = async (id: number, data: UpdateEmployeeScheduleRequest): Promise<EmployeeSchedule> => {
    const response = await apiFetch(`${EMPLOYEE_SCHEDULE_ENDPOINT}${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
    revalidatePath('/admin/schedules');
    revalidatePath(`/admin/schedules/${id}`);
    return employeeScheduleApiSchema.parse(await response.json());
};

export const deleteEmployeeSchedule = async (id: number): Promise<void> => {
    await apiFetch(`${EMPLOYEE_SCHEDULE_ENDPOINT}${id}/`, { method: 'DELETE' });
    revalidatePath('/admin/schedules');
};

// --- Kiosk Device Management ---
const KIOSK_DEVICE_ENDPOINT = 'attendance/admin/kiosks/';

export const getKioskDevices = async (filters: { page?: number; page_size?: number; }): Promise<PaginatedResponse<KioskDevice>> => {
    const url = buildUrlWithParams(KIOSK_DEVICE_ENDPOINT, filters);
    const response = await apiFetch(url);
    return paginatedKioskDeviceSchema.parse(await response.json());
};

export const createKioskDevice = async (data: CreateKioskDeviceRequest): Promise<KioskDeviceOnCreateResponse> => {
    const response = await apiFetch(KIOSK_DEVICE_ENDPOINT, { method: 'POST', body: JSON.stringify(data) });
    revalidatePath('/admin/kiosks');
    return kioskDeviceOnCreateSchema.parse(await response.json());
};

export const updateKioskDevice = async (id: number, data: UpdateKioskDeviceRequest): Promise<KioskDevice> => {
    const response = await apiFetch(`${KIOSK_DEVICE_ENDPOINT}${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
    revalidatePath('/admin/kiosks');
    revalidatePath(`/admin/kiosks/${id}`);
    return kioskDeviceApiSchema.parse(await response.json());
};

export const deleteKioskDevice = async (id: number): Promise<void> => {
    await apiFetch(`${KIOSK_DEVICE_ENDPOINT}${id}/`, { method: 'DELETE' });
    revalidatePath('/admin/kiosks');
};

export const regenerateKioskKeys = async (id: number): Promise<KioskKeyRegenerationResponse> => {
    const response = await apiFetch(`${KIOSK_DEVICE_ENDPOINT}${id}/regenerate-keys/`, { method: 'POST' });
    return await response.json();
};

export const bulkUpdateKioskStatus = async (data: BulkUpdateKioskStatusRequest): Promise<{ updated_count: number }> => {
    const response = await apiFetch(`${KIOSK_DEVICE_ENDPOINT}bulk-update-status/`, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    revalidatePath('/admin/kiosks');
    return await response.json();
};


// --- System Tasks ---
const REPORT_BACKFILL_ENDPOINT = 'attendance/reports/attendance/backfill-reports/';

export const triggerBackfillReports = async (data: BackfillReportsRequest): Promise<{ message: string }> => {
    const response = await apiFetch(REPORT_BACKFILL_ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(data),
    });
    return await response.json();
};