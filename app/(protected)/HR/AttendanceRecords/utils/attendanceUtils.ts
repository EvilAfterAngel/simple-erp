import { API_BASE_URL } from '@/config/defaults';
import { IAttendanceFromAPI, IAttendance } from "../types/attendance-records-types";

// This function transforms data from API to UI format
export const transformAttendanceApiToUi = (apiRecord: IAttendanceFromAPI): IAttendance => {
    return {
        id: apiRecord.id,
        empId: apiRecord.emp_id,
        email: apiRecord.email,
        employeeFullName: apiRecord.employee_full_name,
        branch: apiRecord.branch,
        status: apiRecord.status,
        attendanceDate: apiRecord.attendance_date,
        firstClockIn: apiRecord.first_clock_in,
        firstClockInDisplay: apiRecord.first_clock_in_display,
        lastClockOut: apiRecord.last_clock_out,
        lastClockOutDisplay: apiRecord.last_clock_out_display,
        scheduledStartTime: apiRecord.scheduled_start_time,
        scheduledEndTime: apiRecord.scheduled_end_time,
        totalHours: apiRecord.total_hours,
        overtimeHours: apiRecord.overtime_hours,
        breakDurationHours: apiRecord.break_duration_hours,
        totalBreakSeconds: apiRecord.total_break_seconds,
        punches: apiRecord.punches,
        isManuallyEdited: apiRecord.is_manually_edited,
        timestamp: apiRecord.timestamp,
        lastModified: apiRecord.last_modified,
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

// Helper function to calculate worked hours from punches
export const calculateHoursFromPunches = (punches: Array<{type: string, time: string}>): number => {
    if (!punches || punches.length < 2) return 0;
    
    let totalSeconds = 0;
    
    for (let i = 0; i < punches.length - 1; i += 2) {
        const inPunch = punches[i];
        const outPunch = punches[i + 1];
        
        if (inPunch.type === 'IN' && outPunch.type === 'OUT') {
            const inTime = new Date(inPunch.time).getTime();
            const outTime = new Date(outPunch.time).getTime();
            totalSeconds += (outTime - inTime) / 1000;
        }
    }
    
    return totalSeconds / 3600; // Convert to hours
};

// Helper to format time for display
export const formatTimeDisplay = (isoString: string | null): string => {
    if (!isoString) return 'N/A';
    
    try {
        const date = new Date(isoString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
        return 'Invalid time';
    }
};