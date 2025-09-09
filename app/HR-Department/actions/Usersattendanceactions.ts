//app\HR-Department\actions\Usersattendanceactions.ts
'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { Attendance,attendanceApiSchema,AllBalancesResponse,Leave,leaveApiSchema,Holiday,holidayApiSchema,paginatedLeaveSchema,paginatedHolidaySchema,CreateLeaveRequest,CreateHolidayRequest,AttendanceStatusResponse,PaginatedResponse,LeaveStatus,LeaveType,paginatedAttendanceSchema} from '../types/UsersattendanceTypes';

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

// Helper for building query parameters
const buildQueryParams = (params: Record<string, string | number | undefined | null>) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            queryParams.set(key, String(value));
        }
    });
    return queryParams.toString();
};

const transformApiAttendanceToUI = (apiRecord: z.infer<typeof attendanceApiSchema>): Attendance => {
    const dateFromTimestamp = apiRecord.timestamp
        ? new Date(apiRecord.timestamp).toISOString().split('T')[0]
        : '-';

    const clockInFormatted = apiRecord.clock_in_out_times.length > 0 && apiRecord.clock_in_out_times[0]?.clock_in
        ? new Date(apiRecord.clock_in_out_times[0].clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '-';

    const clockOutFormatted = apiRecord.clock_in_out_times.length > 0 && apiRecord.clock_in_out_times[0]?.clock_out
        ? new Date(apiRecord.clock_in_out_times[0].clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '-';
    
    const breakTimeFormatted = apiRecord.break_start_end_times.length > 0 
        ? `${new Date(apiRecord.break_start_end_times[0].break_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${new Date(apiRecord.break_start_end_times[0].break_end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
        : '-';

    return {
        id: apiRecord.id,
        date: dateFromTimestamp, // Assuming dateFromTimestamp logic is correct from previous fix
        emp_id: apiRecord.emp_id,
        email: apiRecord.email,
        branch: apiRecord.branch,
        clock_in: clockInFormatted,
        clockOut: clockOutFormatted,
        breakTime: breakTimeFormatted,
        // The key part: ensure this value is assignable to commonTypes.Attendance['status']
        status: apiRecord.status, // This should be fine if z.enum passed.
        totalHours: apiRecord.total_hours,
    };
};

const USER_ATTENDANCE_ENDPOINT = 'attendance/user/attendance/';

export const getUserAttendanceList = async (page?: number): Promise<PaginatedResponse<Attendance>> => {
    const queryParams = page ? buildQueryParams({ page }) : '';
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

export const getAttendanceDetail = async (id: number): Promise<Attendance> => {
    const response = await apiFetch(`${USER_ATTENDANCE_ENDPOINT}${id}/`);
    const jsonData = await response.json();
    const validatedData = attendanceApiSchema.parse(jsonData);
    return transformApiAttendanceToUI(validatedData);
};

export const getAttendanceStatus = async (): Promise<AttendanceStatusResponse> => {
    const response = await apiFetch(`${USER_ATTENDANCE_ENDPOINT}status/`);
    return await response.json();
};

export const clockIn = async (): Promise<Attendance> => {
    const response = await apiFetch(`${USER_ATTENDANCE_ENDPOINT}clock-in/`, { method: 'POST' });
    const jsonData = await response.json();
    const validatedData = attendanceApiSchema.parse(jsonData);
    revalidatePath('/dashboard');
    return transformApiAttendanceToUI(validatedData);
};

export const clockOut = async (): Promise<Attendance> => {
    const response = await apiFetch(`${USER_ATTENDANCE_ENDPOINT}clock-out/`, { method: 'POST' });
    const jsonData = await response.json();
    const validatedData = attendanceApiSchema.parse(jsonData);
    revalidatePath('/dashboard');
    return transformApiAttendanceToUI(validatedData);
};

export const startBreak = async (): Promise<{ message: string }> => {
    const response = await apiFetch(`${USER_ATTENDANCE_ENDPOINT}start-break/`, { method: 'POST' });
    const jsonData = await response.json();
    revalidatePath('/dashboard');
    return jsonData;
};

export const endBreak = async (): Promise<{ message: string }> => {
    const response = await apiFetch(`${USER_ATTENDANCE_ENDPOINT}end-break/`, { method: 'POST' });
    const jsonData = await response.json();
    revalidatePath('/dashboard');
    return jsonData;
};


// --- Employee Balance Actions ---
const EMPLOYEE_BALANCE_ENDPOINT = 'attendance/user/balances/';

export const getAllBalances = async (): Promise<AllBalancesResponse> => {
    const response = await apiFetch(`${EMPLOYEE_BALANCE_ENDPOINT}all/`);
    // Custom response shape, assuming AllBalancesResponse type is correct
    return await response.json(); 
};


// --- Leave & Holiday Request Actions ---
const LEAVE_REQUEST_ENDPOINT = 'attendance/requests/leaves/';
const HOLIDAY_REQUEST_ENDPOINT = 'attendance/requests/holidays/';

export const createLeaveRequest = async (data: CreateLeaveRequest): Promise<Leave> => {
    const response = await apiFetch(LEAVE_REQUEST_ENDPOINT, { method: 'POST', body: JSON.stringify(data) });
    const jsonData = await response.json();
    revalidatePath('/my-requests/leaves');
    return leaveApiSchema.parse(jsonData);
};

export const createHolidayRequest = async (data: CreateHolidayRequest): Promise<Holiday> => {
    const response = await apiFetch(HOLIDAY_REQUEST_ENDPOINT, { method: 'POST', body: JSON.stringify(data) });
    const jsonData = await response.json();
    revalidatePath('/my-requests/holidays');
    return holidayApiSchema.parse(jsonData);
};

export const getMyLeaveRequests = async (filters: {
    page?: number;
    pageSize?: number;
    status?: LeaveStatus;
    leave_type?: LeaveType;
}): Promise<PaginatedResponse<Leave>> => {
    const params = {
        page: filters.page,
        page_size: filters.pageSize,
        status: filters.status,
        leave_type: filters.leave_type,
    };
    const queryString = buildQueryParams(params);
    const endpoint = `${LEAVE_REQUEST_ENDPOINT}?${queryString}`;
    
    const response = await apiFetch(endpoint);
    const jsonData = await response.json();
    return paginatedLeaveSchema.parse(jsonData);
};

export const getMyHolidayRequests = async (filters: {
    page?: number;
    pageSize?: number;
    status?: LeaveStatus;
}): Promise<PaginatedResponse<Holiday>> => {
    const params = {
        page: filters.page,
        page_size: filters.pageSize,
        status: filters.status,
    };
    const queryString = buildQueryParams(params);
    const endpoint = `${HOLIDAY_REQUEST_ENDPOINT}?${queryString}`;

    const response = await apiFetch(endpoint);
    const jsonData = await response.json();
    return paginatedHolidaySchema.parse(jsonData);
};