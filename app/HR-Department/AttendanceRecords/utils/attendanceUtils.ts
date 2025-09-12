import { API_BASE_URL } from '@/config/defaults';
import { IAttendanceFromAPI, IAttendance } from "../types/attendance-records-types";

// This function transforms data from API to UI format
export const transformAttendanceApiToUi = (apiRecord: IAttendanceFromAPI): IAttendance => {
    // Construct the clockInOutTimes array from the top-level API fields
    // This will create an array with one entry if clock_in or clock_out has a value,
    // or an empty array if both are null.
    const clockInOutTimesArray: { clock_in: string | null; clock_out: string | null }[] = [];
    if (apiRecord.clock_in || apiRecord.clock_out) {
        clockInOutTimesArray.push({
            clock_in: apiRecord.clock_in,
            clock_out: apiRecord.clock_out
        });
    }

    // Get the first and last entries from this *constructed* array
    const firstClockInOut = clockInOutTimesArray.length > 0 ? clockInOutTimesArray[0] : null;
    const lastClockInOut = clockInOutTimesArray.length > 0 ? clockInOutTimesArray[clockInOutTimesArray.length - 1] : null;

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
        // Use the derived first/last from our constructed array
        firstClockIn: firstClockInOut?.clock_in ?? null,
        lastClockOut: lastClockInOut?.clock_out ?? null,
        clockInOutTimes: clockInOutTimesArray, // This is the array we constructed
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