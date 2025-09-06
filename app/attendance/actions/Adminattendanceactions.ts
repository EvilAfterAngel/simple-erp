// app/attendance/actions/Adminattendanceactions.ts
'use server';

import { revalidatePath } from 'next/cache';
import {
    PaginatedResponse,
    Attendance,
    PaidLeave,
    GlobalHoliday,
    EmployeeSchedule,
    KioskDevice,
    CreateAttendanceRecordRequest,
    UpdateAttendanceRecordRequest,
    CreatePaidLeaveRequest,
    UpdatePaidLeaveRequest,
    CreateGlobalHolidayRequest,
    UpdateGlobalHolidayRequest,
    CreateEmployeeScheduleRequest,
    UpdateEmployeeScheduleRequest,
    CreateKioskDeviceRequest,
    UpdateKioskDeviceRequest,
    BulkUpdateKioskStatusRequest,
    BackfillReportsRequest,
    KioskDeviceOnCreateResponse,
    KioskKeyRegenerationResponse,
    attendanceApiSchema,
    paidLeaveApiSchema,
    globalHolidayApiSchema,
    employeeScheduleApiSchema,
    paginatedPaidLeaveSchema,
    paginatedGlobalHolidaySchema,
    paginatedEmployeeScheduleSchema,
    paginatedKioskDeviceSchema,
    kioskDeviceApiSchema,
    kioskDeviceOnCreateSchema,
} from '../types/AdminattendanceTypes';

// Re-export all actions from the manager level, making them available to admins
export * from './Managerattendanceactions';

// Import helpers from manager file to avoid duplication
import { apiFetch, buildUrlWithParams, transformAttendanceApiToUi } from './Managerattendanceactions';

// ===================================================================
// ADMIN-ONLY API ACTIONS
// ===================================================================

// --- Full Attendance Record Management (CUD Operations) ---
const ATTENDANCE_RECORDS_ENDPOINT_ADMIN = 'attendance/admin/attendance-records/';

export const createAttendanceRecord = async (data: CreateAttendanceRecordRequest): Promise<Attendance> => {
    const response = await apiFetch(ATTENDANCE_RECORDS_ENDPOINT_ADMIN, { method: 'POST', body: JSON.stringify(data) });
    revalidatePath('/admin/attendance-records');
    
    // CORRECTED: Parse the raw data, then transform it to the UI model
    const parsedData = attendanceApiSchema.parse(await response.json());
    return transformAttendanceApiToUi(parsedData);
};

export const updateAttendanceRecord = async (id: number, data: UpdateAttendanceRecordRequest): Promise<Attendance> => {
    const response = await apiFetch(`${ATTENDANCE_RECORDS_ENDPOINT_ADMIN}${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
    revalidatePath('/admin/attendance-records');
    revalidatePath(`/admin/attendance-records/${id}`);

    // CORRECTED: Parse the raw data, then transform it to the UI model
    const parsedData = attendanceApiSchema.parse(await response.json());
    return transformAttendanceApiToUi(parsedData);
};

export const deleteAttendanceRecord = async (id: number): Promise<void> => {
    await apiFetch(`${ATTENDANCE_RECORDS_ENDPOINT_ADMIN}${id}/`, { method: 'DELETE' });
    revalidatePath('/admin/attendance-records');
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