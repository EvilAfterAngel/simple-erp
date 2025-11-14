import { API_BASE_URL } from '@/config/defaults';
import { IAttendanceFromAPI, IAttendance } from "../types/attendance-records-types";

// This function transforms data from API to UI format
export const transformAttendanceApiToUi = (apiRecord: IAttendanceFromAPI): IAttendance => {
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
        clockIn: apiRecord.clock_in, // Direct mapping
        clockOut: apiRecord.clock_out, // Direct mapping
        breakStartEndTimes: apiRecord.break_start_end_times,
    };
};

export const buildUrlWithParams = (baseUrl: string, params: Record<string, string | number | boolean | undefined | null>): string => {
    const url = new URL(baseUrl, API_BASE_URL);
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            url.searchParams.append(key, String(value));
        }
    });
    return url.toString();
};

// Optional: Add datetime parsing utilities
export const parseAPIDatetime = (dateString: string | null): Date | null => {
    if (!dateString) return null;
    return new Date(dateString);
};

export const formatDateForUI = (date: Date | null): string => {
    if (!date) return '';
    return date.toLocaleString(); // Adjust format as needed
};