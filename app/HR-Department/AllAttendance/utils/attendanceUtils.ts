import { API_BASE_URL } from '@/config/defaults';
import { IAttendanceFromAPI, IAttendance } from "../types/AllAttendanceTypes";

// This function transforms data from API to UI format
export const transformAttendanceApiToUi = (apiRecord: IAttendanceFromAPI): IAttendance => {
    const firstClockInOut = apiRecord.clock_in_out_times?.[0];
    const lastClockInOut = apiRecord.clock_in_out_times?.[apiRecord.clock_in_out_times.length - 1];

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
        firstClockIn: firstClockInOut?.clock_in ?? null,
        lastClockOut: lastClockInOut?.clock_out ?? null,
        clockInOutTimes: apiRecord.clock_in_out_times,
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