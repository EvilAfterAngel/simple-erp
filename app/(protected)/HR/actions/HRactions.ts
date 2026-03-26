//app\(protected)\HR\actions\HRactions.ts
'use server';

import z from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { EmployeeAttendanceDetail, EmployeeSummary, Attendance, EmployeeAttendanceReport, GetEmployeeAttendanceByIdOptions, GetEmployeeAttendancesOptions, PaginatedEmployeeList, Employee, PaginatedGlobalHolidayResponse, GlobalHoliday, GlobalHolidayFormData, PaginatedLeaveRequestResponse, SetStatusPayload, PaginatedHolidayRequestResponse, ApprovalStatistics, PaginatedPaidLeaveResponse, EmployeeListItem, PaidLeave, PaidLeaveFormData } from '@/app/(protected)/HR/types/HRtypes';
import { createPaginatedResponseSchema, KioskDeviceCreatePayload, kioskDeviceSchema, PaginatedResponse, IAttendance, attendanceApiSchema, transformAttendanceApiToUi, ICreateAttendanceRecordRequest, IUpdateAttendanceRecordRequest, PaginatedEmployeeResponse, paginatedEmployeeSchema, employeeSchema, EmployeeScheduleListFilter, PaginatedEmployeeScheduleResponse, paginatedEmployeeScheduleSchema, EmployeeSchedule, employeeScheduleApiSchema, CreateEmployeeScheduleRequest, createEmployeeScheduleRequestSchema, UpdateEmployeeScheduleRequest, updateEmployeeScheduleRequestSchema } from '@/app/(protected)/HR/actions/HRschema';
import { BranchAttendanceSetting, branchAttendanceSettingApiSchema, CreateBranchAttendanceSettingRequest, PaginatedBranchAttendanceSettingResponse, UpdateBranchAttendanceSettingRequest } from '@/app/(protected)/HR/actions/HRschema';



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
        console.error('Raw response data:', jsonData);
        throw new Error(`Failed to parse API response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

function buildUrlWithParams(baseUrl: string, params: Record<string, string | number | boolean | undefined | null>): string {
    const url = new URL(baseUrl, API_BASE_URL);
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            url.searchParams.append(key, String(value));
        }
    });
    return url.toString();
}

const buildQueryParams = (params: Record<string, string | number | undefined>) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            queryParams.set(key, String(value));
        }
    });
    return queryParams.toString();
};

// Correct endpoints based on your Django URLs
const ATTENDANCE_ENDPOINT = 'attendance/attendance/';
const KIOSK_API_ENDPOINT = 'attendance/kiosks/';
const BRANCH_SETTINGS_ENDPOINT = 'attendancetimes/';
const EMPLOYEE_ATTENDANCE_ENDPOINT = 'attendance/manager/employee-attendance/';
const EMPLOYEES_ENDPOINT = 'attendance/employees/';
const ADMIN_EMPLOYEE_SCHEDULES_ENDPOINT = 'attendance/admin/employee-schedules/';
const MANAGER_EMPLOYEE_SCHEDULES_ENDPOINT = 'attendance/attendance/employee-schedules/';
const GLOBAL_HOLIDAY_ENDPOINT = 'attendance/global-holidays/';
const LEAVES_ENDPOINT = 'attendance/leaves/';
const HOLIDAYS_ENDPOINT = 'attendance/holidays/';
const PAID_LEAVE_ENDPOINT = 'attendance/paid-leaves/';
const EMPLOYEE_LIST_ENDPOINT = 'attendance/employees/';

const paginatedKioskDeviceSchema = createPaginatedResponseSchema(kioskDeviceSchema);

export interface EmployeeSummaryFilters {
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
  branch?: string;
  search?: string;
}

export interface AttendanceRecord {
  id: string;
  timestamp: string;
  total_hours: number;
  overtime_hours: number;
  status?: string;
  check_in?: string;
  check_out?: string;
}

export interface PaginatedEmployeeSummaryResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: EmployeeSummary[];
}

export const getEmployeeSummaries = async (
  filters: EmployeeSummaryFilters = {}
): Promise<PaginatedEmployeeSummaryResponse> => {
  try {
    const queryParams = new URLSearchParams();
    
    if (filters.start_date) queryParams.append('start_date', filters.start_date);
    if (filters.end_date) queryParams.append('end_date', filters.end_date);
    if (filters.page) queryParams.append('page', filters.page.toString());
    if (filters.page_size) queryParams.append('page_size', filters.page_size.toString());
    if (filters.branch) queryParams.append('branch', filters.branch);
    if (filters.search) queryParams.append('search', filters.search);

    // FIXED: Use the correct endpoint - matches your Django URL
    const url = `attendance/attendance-summaries/?${queryParams.toString()}`;  // CHANGED!
    const response = await apiFetch(url, { method: 'GET' });

    const data: PaginatedEmployeeSummaryResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching employee summaries:', error);
    throw error;
  }
};

export const getEmployeeSummariesCsvExportUrl = async (
    filters: Omit<EmployeeSummaryFilters, 'page' | 'page_size'> = {}
): Promise<string> => {
    const queryParams = new URLSearchParams();
    if (filters.start_date) queryParams.append('start_date', filters.start_date);
    if (filters.end_date) queryParams.append('end_date', filters.end_date);
    if (filters.branch) queryParams.append('branch', filters.branch);
    if (filters.search) queryParams.append('search', filters.search);

    const queryString = queryParams.toString();
    // FIXED: This uses AttendanceViewSet.export_csv - correct endpoint
    const endpoint = `attendance/employee-summaries/export-csv/`;  // THIS IS CORRECT!
    
    return `${API_BASE_URL}${endpoint}?${queryString}`;
};

export const getEmployeeAttendanceLog = async (
  employeeId: string,
  startDate?: string,
  endDate?: string
): Promise<EmployeeAttendanceDetail> => {
  try {
    const queryParams = new URLSearchParams();
    if (startDate) queryParams.append('start_date', startDate);
    if (endDate) queryParams.append('end_date', endDate);
    
    const queryString = queryParams.toString();
    // FIXED: This uses EmployeeViewSet.employee_attendance action
    const url = `attendance/employees/${employeeId}/attendance${queryString ? `?${queryString}` : ''}`;  // ADDED 'attendance/' prefix
    
    const response = await apiFetch(url);
    const data: EmployeeAttendanceDetail = await response.json();
    return data;
  } catch (error) {
    console.error(`Error fetching attendance log for employee ${employeeId}:`, error);
    throw error;
  }
};

export const revalidateEmployeeSummaries = async (): Promise<void> => {
  revalidatePath('/HR/Attendance-Summary');
};

export const getEmployeeSummaryById = async (
  employeeId: string,
  filters?: {
    start_date?: string;
    end_date?: string;
  }
): Promise<EmployeeSummary> => {
  try {
    const queryParams = new URLSearchParams();
    
    if (filters?.start_date) queryParams.append('start_date', filters.start_date);
    if (filters?.end_date) queryParams.append('end_date', filters.end_date);
    
    const queryString = queryParams.toString();
    // This matches the retrieve endpoint you just created
    const url = `attendance/attendance-summaries/${employeeId}/${queryString ? `?${queryString}` : ''}`;
    
    const response = await apiFetch(url, { method: 'GET' });

    const data: EmployeeSummary = await response.json();
    return data;
  } catch (error) {
    console.error(`Error fetching employee summary for ID ${employeeId}:`, error);
    throw error;
  }
};

export async function getKioskDevices(page = 1, pageSize = 10) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}?page=${page}&page_size=${pageSize}`);
    const data = await response.json();
    return paginatedKioskDeviceSchema.parse(data);
}

export async function getKioskDeviceById(id: number) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/`);
    const data = await response.json();
    return kioskDeviceSchema.parse(data);
}

export async function createKioskDevice(payload: KioskDeviceCreatePayload) {
    const response = await apiFetch(KIOSK_API_ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    const newDevice = await response.json();
    revalidatePath('/dashboard/attendance/devices');
    return { success: true, data: kioskDeviceSchema.parse(newDevice) };
}

export async function updateKioskDevice(id: number, payload: Partial<KioskDeviceCreatePayload>) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/`, {
        method: 'PATCH', // Changed from PUT to PATCH
        body: JSON.stringify(payload),
    });
    const updatedDevice = await response.json();
    revalidatePath('/dashboard/attendance/devices');
    revalidatePath(`/dashboard/attendance/devices/${id}`);
    return { success: true, data: kioskDeviceSchema.parse(updatedDevice) };
}

export async function replaceKioskDevice(id: number, payload: KioskDeviceCreatePayload) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/`, {
        method: 'PUT',
        body: JSON.stringify(payload),
    });
    const updatedDevice = await response.json();
    revalidatePath('/dashboard/attendance/devices');
    revalidatePath(`/dashboard/attendance/devices/${id}`);
    return { success: true, data: kioskDeviceSchema.parse(updatedDevice) };
}

export async function deleteKioskDevice(id: number) {
    const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/`, {
        method: 'DELETE',
    });
    revalidatePath('/dashboard/attendance/devices');
    return { success: true };
}

export async function regenerateKioskKeys(id: number) {
    try {
        // Check if this endpoint exists - it's not in your Django URLs
        const response = await apiFetch(`${KIOSK_API_ENDPOINT}${id}/regenerate-keys/`, {
            method: 'POST',
        });
        const data = await response.json();
        revalidatePath('/dashboard/attendance/devices');
        revalidatePath(`/dashboard/attendance/devices/${id}`);
        return { success: true, data };
    } catch (error) {
        console.error('Failed to regenerate keys. This endpoint might not exist:', error);
        throw new Error('Key regeneration is not supported by the API.');
    }
}

export const getAttendanceRecords = async (filters: {
    [key: string]: string | number | boolean | undefined | null;
    page?: number;
    page_size?: number;
} = {}): Promise<PaginatedResponse<IAttendance>> => {
    const url = buildUrlWithParams(ATTENDANCE_ENDPOINT, filters);
    const response = await apiFetch(url);
    const jsonData = await response.json();
    const paginatedSchema = createPaginatedResponseSchema(attendanceApiSchema);

    let parsedData;
    try {
        parsedData = paginatedSchema.parse(jsonData);
    } catch (error) {
        console.error("Zod validation error in getAttendanceRecords:", error);
        console.error('Raw API response:', jsonData);
        throw new Error("Failed to parse attendance records from API.");
    }
    
    const transformedResults = parsedData.results.map((apiRecord) => {
        return transformAttendanceApiToUi(apiRecord);
    });

    return {
        ...parsedData,
        results: transformedResults,
    };
};

export const getAttendanceRecordById = async (id: number): Promise<IAttendance> => {
    const parsedData = await apiFetchAndParse(
        attendanceApiSchema,
        `${ATTENDANCE_ENDPOINT}${id}/`
    );
    return transformAttendanceApiToUi(parsedData);
};

export const getAttendanceStatus = async (): Promise<any> => {
    const response = await apiFetch(`${ATTENDANCE_ENDPOINT}status/`);
    return await response.json();
};

export const clockIn = async (): Promise<IAttendance> => {
    const response = await apiFetch(`${ATTENDANCE_ENDPOINT}clock-in/`, {
        method: 'POST',
    });
    
    revalidatePath('/HR/attendance');
    revalidatePath('/attendance');
    revalidatePath('/dashboard'); // If you have a dashboard
    
    const jsonData = await response.json();
    let parsedData;
    try {
        parsedData = attendanceApiSchema.parse(jsonData);
    } catch (error) {
        console.error("Zod validation error in clockIn:", error);
        console.error('Raw response:', jsonData);
        throw new Error("Failed to parse clock-in response.");
    }

    return transformAttendanceApiToUi(parsedData);
};

export const clockOut = async (): Promise<IAttendance> => {
    const response = await apiFetch(`${ATTENDANCE_ENDPOINT}clock-out/`, {
        method: 'POST',
    });
    
    revalidatePath('/HR/attendance');
    revalidatePath('/attendance');
    revalidatePath('/dashboard');
    
    const jsonData = await response.json();
    let parsedData;
    try {
        parsedData = attendanceApiSchema.parse(jsonData);
    } catch (error) {
        console.error("Zod validation error in clockOut:", error);
        console.error('Raw response:', jsonData);
        throw new Error("Failed to parse clock-out response.");
    }

    return transformAttendanceApiToUi(parsedData);
};

export const createAttendanceRecord = async (data: ICreateAttendanceRecordRequest): Promise<IAttendance> => {
    const response = await apiFetch(ATTENDANCE_ENDPOINT, { 
        method: 'POST', 
        body: JSON.stringify(data) 
    });
    
    revalidatePath('/HR/attendance');
    revalidatePath('/attendance');
    
    const jsonData = await response.json();
    let parsedData;
    try {
        parsedData = attendanceApiSchema.parse(jsonData);
    } catch (error) {
        console.error("Zod validation error in createAttendanceRecord:", error);
        console.error('Raw response:', jsonData);
        throw new Error("Failed to parse newly created attendance record.");
    }

    return transformAttendanceApiToUi(parsedData);
};

export const updateAttendanceRecord = async (
  id: number, 
  updateData: IUpdateAttendanceRecordRequest
): Promise<IAttendance> => {
  try {
    const response = await apiFetch(`${ATTENDANCE_ENDPOINT}${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(updateData),
    });

    revalidatePath('/HR/attendance');
    revalidatePath('/attendance');
    revalidatePath(`/HR/AttendanceRecords/${id}`);
    revalidatePath(`/attendance/${id}`);
    
    const jsonData = await response.json();
    let parsedData;
    try {
      parsedData = attendanceApiSchema.parse(jsonData);
    } catch (error) {
      console.error("Zod validation error in updateAttendanceRecord:", error);
      console.error('Raw response:', jsonData);
      throw new Error("Failed to parse updated attendance record.");
    }

    return transformAttendanceApiToUi(parsedData);
  } catch (error) {
    console.error('Error updating attendance record:', error);
    throw error;
  }
};

export const deleteAttendanceRecord = async (id: number): Promise<void> => {
    await apiFetch(`${ATTENDANCE_ENDPOINT}${id}/`, { 
        method: 'DELETE' 
    });
    
    revalidatePath('/HR/attendance');
    revalidatePath('/attendance');
};

export const exportAttendanceCSV = async (filters: Record<string, string | number | boolean | undefined | null> = {}): Promise<Blob> => {
    const url = buildUrlWithParams(`${ATTENDANCE_ENDPOINT}export-csv/`, filters);
    const response = await apiFetch(url);
    
    if (!response.ok) {
        await handleApiError(response);
    }
    
    return await response.blob();
};

export const getMyAttendance = async (filters: {
    [key: string]: string | number | boolean | undefined | null;
    page?: number;
    page_size?: number;
} = {}): Promise<PaginatedResponse<IAttendance>> => {  // Changed from I.Attendance to IAttendance
    const url = buildUrlWithParams(`${ATTENDANCE_ENDPOINT}my-attendance/`, filters);
    const response = await apiFetch(url);
    const jsonData = await response.json();
    const paginatedSchema = createPaginatedResponseSchema(attendanceApiSchema);

    let parsedData;
    try {
        parsedData = paginatedSchema.parse(jsonData);
    } catch (error) {
        console.error("Zod validation error in getMyAttendance:", error);
        console.error('Raw API response:', jsonData);
        throw new Error("Failed to parse my attendance records from API.");
    }
    
    const transformedResults = parsedData.results.map((apiRecord) => {
        return transformAttendanceApiToUi(apiRecord);
    });

    return {
        ...parsedData,
        results: transformedResults,
    };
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

export async function getEmployeeAttendances(
  options: GetEmployeeAttendancesOptions = {}
): Promise<PaginatedEmployeeList> {
  const params = new URLSearchParams(
    Object.entries(options).reduce((acc, [key, value]) => {
      if (value !== undefined && value !== null) {
        acc[key] = String(value);
      }
      return acc;
    }, {} as Record<string, string>)
  );
  
  const queryString = params.toString();
  const url = `${EMPLOYEE_ATTENDANCE_ENDPOINT}${queryString ? `?${queryString}` : ''}`;
  
  const response = await apiFetch(url);
  return response.json();
}

export async function getEmployeeAttendanceById(
  employeeId: number,
  options: GetEmployeeAttendanceByIdOptions = {}
): Promise<EmployeeAttendanceReport> {
  if (!employeeId) {
    throw new Error("Employee ID is required to fetch an attendance report.");
  }
  
  // Build query parameters safely
  const params = new URLSearchParams();
  if (options.start_date) params.append('start_date', options.start_date);
  if (options.end_date) params.append('end_date', options.end_date);

  const queryString = params.toString();
  const url = `${EMPLOYEE_ATTENDANCE_ENDPOINT}${employeeId}/${queryString ? `?${queryString}` : ''}`;

  const response = await apiFetch(url);
  return response.json();
}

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

export const getEmployeeById = async (id: number): Promise<Employee> => {
    const endpoint = `${EMPLOYEES_ENDPOINT}${id}/`;
    const response = await apiFetch(endpoint);
    const jsonData = await response.json();
    return employeeSchema.parse(jsonData);
};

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

export const deleteEmployeeSchedule = async (id: number): Promise<void> => {
    const endpoint = `${ADMIN_EMPLOYEE_SCHEDULES_ENDPOINT}${id}/`;
    
    await apiFetch(endpoint, {
        method: 'DELETE',
    });

    revalidatePath('/schedules');
    revalidatePath('/admin/schedules');
    revalidatePath('/employees');
};

export async function fetchGlobalHolidays(queryParams: Record<string, string | number> = {}): Promise<PaginatedGlobalHolidayResponse> {
  try {
    const url = buildUrlWithParams(GLOBAL_HOLIDAY_ENDPOINT, queryParams);
    
    const response = await apiFetch(url);
    const data: PaginatedGlobalHolidayResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Failed to fetch global holidays:", error);
    throw error;
  }
}

export async function fetchGlobalHolidayById(holidayId: number): Promise<GlobalHoliday> {
  try {
    const response = await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}${holidayId}/`);
    const holiday: GlobalHoliday = await response.json();
    return holiday;
  } catch (error) {
    console.error(`Failed to fetch global holiday with ID ${holidayId}:`, error);
    throw error;
  }
}

export async function createGlobalHoliday(holidayData: GlobalHolidayFormData): Promise<GlobalHoliday> {
  try {
    const response = await apiFetch(GLOBAL_HOLIDAY_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(holidayData),
    });
    const newHoliday: GlobalHoliday = await response.json();
    revalidatePath('/HR-Department/Holidays/GlobalHoliday');
    revalidatePath('/HR-Department/Holidays');
    revalidatePath('/HR-Department/dashboard');
    
    return newHoliday;
  } catch (error) {
    console.error("Failed to create global holiday:", error);
    throw error;
  }
}

export async function updateGlobalHoliday(holidayId: number, holidayData: GlobalHolidayFormData): Promise<GlobalHoliday> {
  try {
    const response = await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}${holidayId}/`, {
      method: 'PATCH',
      body: JSON.stringify(holidayData),
    });
    const updatedHoliday: GlobalHoliday = await response.json();
    revalidatePath('/HR-Department/Holidays/GlobalHoliday');
    revalidatePath(`/HR-Department/Holidays/GlobalHoliday/${holidayId}`);
    revalidatePath('/HR-Department/Holidays');
    
    return updatedHoliday;
  } catch (error) {
    console.error(`Failed to update global holiday ${holidayId}:`, error);
    throw error;
  }
}

export async function replaceGlobalHoliday(holidayId: number, holidayData: GlobalHolidayFormData): Promise<GlobalHoliday> {
  try {
    const response = await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}${holidayId}/`, {
      method: 'PUT',
      body: JSON.stringify(holidayData),
    });
    const updatedHoliday: GlobalHoliday = await response.json();
    
    revalidatePath('/HR-Department/Holidays/GlobalHoliday');
    revalidatePath(`/HR-Department/Holidays/GlobalHoliday/${holidayId}`);
    revalidatePath('/HR-Department/Holidays');
    
    return updatedHoliday;
  } catch (error) {
    console.error(`Failed to replace global holiday ${holidayId}:`, error);
    throw error;
  }
}

export async function deleteGlobalHoliday(holidayId: number): Promise<void> {
  try {
    await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}${holidayId}/`, {
      method: 'DELETE',
    });
    
    revalidatePath('/HR-Department/Holidays/GlobalHoliday');
    revalidatePath('/HR-Department/Holidays');
    revalidatePath('/HR-Department/dashboard');
    
  } catch (error) {
    console.error(`Failed to delete global holiday ${holidayId}:`, error);
    throw error;
  }
}

export async function checkGlobalHolidayExists(date: string): Promise<{ exists: boolean }> {
  try {
    const response = await apiFetch(`${GLOBAL_HOLIDAY_ENDPOINT}check-existing/`, {
      method: 'POST',
      body: JSON.stringify({ date }),
    });
    return await response.json();
  } catch (error) {
    console.error(`Failed to check if global holiday exists for date ${date}:`, error);
    throw error;
  }
}

export async function getGlobalHolidayTotals(year?: number, overall?: boolean): Promise<any> {
  try {
    const queryParams = new URLSearchParams();
    if (year) queryParams.append('year', year.toString());
    if (overall) queryParams.append('overall', overall.toString());
    
    const url = `${GLOBAL_HOLIDAY_ENDPOINT}totals/?${queryParams.toString()}`;
    const response = await apiFetch(url);
    return await response.json();
  } catch (error) {
    console.error("Failed to get global holiday totals:", error);
    throw error;
  }
}

export async function fetchLeaveRequests(status: 'Pending' | 'Approved' | 'Rejected', page: number): Promise<PaginatedLeaveRequestResponse> {
  try {
    const url = new URL(`${API_BASE_URL}${LEAVES_ENDPOINT}`);
    url.searchParams.append('status', status);
    url.searchParams.append('page', String(page));
    const response = await apiFetch(url.toString());
    return await response.json();
  } catch (error) {
    console.error(`Failed to fetch ${status} leave requests:`, error);
    throw error;
  }
}

export async function setLeaveRequestStatus(leaveId: number, payload: SetStatusPayload): Promise<void> {
  try {
    const actionEndpoint = payload.action === 'approve' ? 'approve/' : 'reject/';
    
    await apiFetch(`${LEAVES_ENDPOINT}${leaveId}/${actionEndpoint}`, {
      method: 'PATCH',
      body: JSON.stringify({}),
    });
    revalidatePath('/hr-department/approvals');
  } catch (error) {
    console.error(`Failed to set status for leave request ${leaveId}:`, error);
    throw error;
  }
}

export async function fetchHolidayRequests(status: 'Pending' | 'Approved' | 'Rejected', page: number): Promise<PaginatedHolidayRequestResponse> {
    try {
        const url = new URL(`${API_BASE_URL}${HOLIDAYS_ENDPOINT}`);
        url.searchParams.append('status', status);
        url.searchParams.append('page', String(page));
        const response = await apiFetch(url.toString());
        return await response.json();
    } catch (error) {
        console.error(`Failed to fetch ${status} holiday requests:`, error);
        throw error;
    }
}

export async function setHolidayRequestStatus(holidayId: number, payload: SetStatusPayload): Promise<void> {
    try {
        const actionEndpoint = payload.action === 'approve' ? 'approve/' : 'reject/';
        
        await apiFetch(`${HOLIDAYS_ENDPOINT}${holidayId}/${actionEndpoint}`, {
            method: 'PATCH',
            body: JSON.stringify({}),
        });
        revalidatePath('/hr-department/approvals');
    } catch (error) {
        console.error(`Failed to set status for holiday request ${holidayId}:`, error);
        throw error;
    }
}

export async function fetchApprovalStatistics(): Promise<ApprovalStatistics> {
    try {
        const pendingLeavesResponse = await apiFetch(`${LEAVES_ENDPOINT}?status=Pending&page_size=1`);
        const pendingLeavesData = await pendingLeavesResponse.json();
        const pendingHolidaysResponse = await apiFetch(`${HOLIDAYS_ENDPOINT}?status=Pending&page_size=1`);
        const pendingHolidaysData = await pendingHolidaysResponse.json();
        const approvedLeavesResponse = await apiFetch(`${LEAVES_ENDPOINT}?status=Approved&page_size=1`);
        const approvedLeavesData = await approvedLeavesResponse.json();
        const approvedHolidaysResponse = await apiFetch(`${HOLIDAYS_ENDPOINT}?status=Approved&page_size=1`);
        const approvedHolidaysData = await approvedHolidaysResponse.json();
        const totalProcessed = (approvedLeavesData.count || 0) + (approvedHolidaysData.count || 0);
        const totalApproved = (approvedLeavesData.count || 0) + (approvedHolidaysData.count || 0);
        const approvalRate = totalProcessed > 0 ? (totalApproved / totalProcessed * 100) : 0;
        
        return {
            pending_leaves: pendingLeavesData.count || 0,
            pending_holidays: pendingHolidaysData.count || 0,
            approval_rate: Math.round(approvalRate * 100) / 100
        };
        
    } catch (error) {
        console.error("Failed to fetch approval statistics:", error);
        return {
            pending_leaves: 0,
            pending_holidays: 0,
            approval_rate: 0
        };
    }
}

export async function fetchEmployees(): Promise<EmployeeListItem[]> {
  let allEmployees: EmployeeListItem[] = [];
  let nextPageUrl: string | null = EMPLOYEE_LIST_ENDPOINT; 

  try {
    while (nextPageUrl) {
      const response = await apiFetch(nextPageUrl);
      const data = await response.json();
      if (data.results) {
        allEmployees = allEmployees.concat(data.results);
        nextPageUrl = data.next ? data.next.replace(API_BASE_URL, '') : null;
      } else if (Array.isArray(data)) {
        allEmployees = allEmployees.concat(data);
        nextPageUrl = null;
      } else {
        console.error('Unexpected response format from employees endpoint:', data);
        throw new Error('Invalid response format from employees API');
      }
    }
    return allEmployees;
  } catch (error) {
    console.error("Failed to fetch all employees:", error);
    throw error;
  }
}

export async function fetchPaidLeaves(queryParams: Record<string, string | number>): Promise<PaginatedPaidLeaveResponse> {
  try {
    const queryString = new URLSearchParams();
    Object.entries(queryParams).forEach(([key, value]) => {
      queryString.append(key, String(value));
    });
    
    const url = `${PAID_LEAVE_ENDPOINT}${queryString.toString() ? `?${queryString.toString()}` : ''}`;
    const response = await apiFetch(url);
    const data: PaginatedPaidLeaveResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Failed to fetch paid leave entitlements:", error);
    throw error;
  }
}

export async function fetchPaidLeaveById(id: number): Promise<PaidLeave> {
  try {
    const response = await apiFetch(`${PAID_LEAVE_ENDPOINT}${id}/`);
    return await response.json();
  } catch (error) {
    console.error(`Failed to fetch paid leave with ID ${id}:`, error);
    throw error;
  }
}

export async function createPaidLeave(formData: PaidLeaveFormData): Promise<PaidLeave> {
  try {
    const response = await apiFetch(PAID_LEAVE_ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(formData),
    });
    revalidatePath('/HR-Department/Holidays/PaidLeave');
    revalidatePath('/HR/entitlements');
    revalidatePath('/hr/paid-leaves');
    
    return await response.json();
  } catch (error) {
    console.error("Failed to create paid leave entitlement:", error);
    throw error;
  }
}

export async function updatePaidLeave(id: number, formData: Omit<PaidLeaveFormData, 'employee' | 'year'>): Promise<PaidLeave> {
  try {
    const response = await apiFetch(`${PAID_LEAVE_ENDPOINT}${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(formData),
    });
    revalidatePath('/HR-Department/Holidays/PaidLeave');
    revalidatePath(`/HR-Department/Holidays/PaidLeave/${id}`);
    revalidatePath('/HR/entitlements');
    revalidatePath('/hr/paid-leaves');
    
    return await response.json();
  } catch (error) {
    console.error(`Failed to update paid leave ${id}:`, error);
    throw error;
  }
}

export async function deletePaidLeave(id: number): Promise<void> {
  try {
    await apiFetch(`${PAID_LEAVE_ENDPOINT}${id}/`, {
      method: 'DELETE',
    });
    revalidatePath('/HR-Department/Holidays/PaidLeave');
    revalidatePath('/HR/entitlements');
    revalidatePath('/hr/paid-leaves');
    
  } catch (error) {
    console.error(`Failed to delete paid leave ${id}:`, error);
    throw error;
  }
}

export async function fetchMyLeaveBalance(): Promise<any> {
  try {
    const response = await apiFetch(`${PAID_LEAVE_ENDPOINT}my-balance/`);
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch my leave balance:', error);
    throw error;
  }
}