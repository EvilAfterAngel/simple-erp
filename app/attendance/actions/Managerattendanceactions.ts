// app/attendance/actions/Managerattendanceactions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import {
    Attendance,
    AttendanceReport,
    AttendanceReportFilters,
    EmployeeSchedule,
    EmployeeSummary,
    Holiday,
    Leave,
    ManagerHolidayRequestFilters,
    ManagerLeaveRequestFilters,
    PaginatedResponse,
    SetApprovalStatusRequest,
    ApprovalStatistics,
    paginatedAttendanceReportSchema,
    paginatedAttendanceSchema,
    paginatedEmployeeScheduleSchema,
    paginatedEmployeeSummarySchema,
    paginatedHolidaySchema,
    paginatedLeaveSchema,
    holidayApiSchema,
    leaveApiSchema,
    AttendanceFromAPI,
} from '../types/ManagerattendanceTypes';


export const transformAttendanceApiToUi = (apiRecord: AttendanceFromAPI): Attendance => {
    const firstEntry = apiRecord.clock_in_out_times[0];
    const lastEntry = apiRecord.clock_in_out_times[apiRecord.clock_in_out_times.length - 1];

    return {
        id: apiRecord.id,
        empId: apiRecord.emp_id,
        email: apiRecord.email,
        branch: apiRecord.branch,
        status: apiRecord.status,
        timestamp: apiRecord.timestamp,
        lastModified: apiRecord.last_modified,
        totalHours: apiRecord.total_hours,
        overtimeHours: apiRecord.overtime_hours,
        firstClockIn: firstEntry?.clock_in ?? null,
        lastClockOut: lastEntry?.clock_out ?? null,
        clockInOutTimes: apiRecord.clock_in_out_times,
        breakStartEndTimes: apiRecord.break_start_end_times,
    };
};

// --- GENERIC API HELPERS ---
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

export const buildUrlWithParams = (baseUrl: string, params: object): string => {
    const url = new URL(baseUrl, API_BASE_URL);
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            url.searchParams.append(key, String(value));
        }
    });
    return url.toString();
};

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
const ATTENDANCE_RECORDS_ENDPOINT = 'attendance/admin/attendance-records/';
const LEAVE_REQUESTS_ENDPOINT = 'attendance/requests/leaves/';
const HOLIDAY_REQUESTS_ENDPOINT = 'attendance/requests/holidays/';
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
    const url = buildUrlWithParams(LEAVE_REQUESTS_ENDPOINT, filters);
    const response = await apiFetch(url);
    return paginatedLeaveSchema.parse(await response.json());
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