//app\(protected)\HR\actions\HRschema.ts
import { z } from 'zod';

export function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().url().nullable(),
        previous: z.string().url().nullable(),
        results: z.array(itemSchema),
    });
}

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export const kioskDeviceSchema = z.object({
    id: z.number(),
    branch: z.number().nullable(),
    branch_name: z.string().optional().nullable(),
    name: z.string().min(1, 'Name is required'),
    api_key: z.string(),
    is_active: z.boolean(),
    created_at: z.string(),
});
export type KioskDevice = z.infer<typeof kioskDeviceSchema>;

export const kioskDeviceFormSchema = z.object({
    name: z.string().min(3, { message: 'Device name must be at least 3 characters long.' }),
    branch: z.number()
        .refine((val) => val > 0, { 
            message: "Please select a valid branch.",
            path: ['branch'] 
        }),
    is_active: z.boolean(),
})
    .required({
        name: true,
        branch: true,
        is_active: true,
});

export type KioskDeviceCreatePayload = z.infer<typeof kioskDeviceFormSchema>;

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export const punchSchema = z.object({
    type: z.enum(['IN', 'OUT']),
    time: z.string().datetime({ offset: true }),
});

export interface IPunch extends z.infer<typeof punchSchema> {}

export const breakPairSchema = z.object({
    break_start: z.string().datetime({ offset: true }).nullable(),
    break_end: z.string().datetime({ offset: true }).nullable(),
});

export interface IBreakPair extends z.infer<typeof breakPairSchema> {}

export const AttendanceStatusChoices = [
    "Present", "Absent", "Holiday", "Unpaid Holiday", "Off Day", "Sick Leave",
    "Annual Leave", "Casual Leave", "Unpaid Leave", "Paid Holiday", "Paid Leave", "Global Holiday",
    "Early Out", "Late"
] as const;
export type AttendanceStatus = typeof AttendanceStatusChoices[number];

export interface IAttendance {
    id: number;
    empId: string;
    email: string;
    employeeFullName: string;
    branch: string;
    status: AttendanceStatus;
    attendanceDate: string;
    firstClockIn: string | null;
    firstClockInDisplay: string | null;
    lastClockOut: string | null;
    lastClockOutDisplay: string | null;
    scheduledStartTime: string | null;
    scheduledEndTime: string | null;
    totalHours: number;
    overtimeHours: number;
    breakDurationHours: number;
    totalBreakSeconds: number;
    punches: IPunch[];
    isManuallyEdited: boolean;
    timestamp: string;
    lastModified: string;
}

export const attendanceApiSchema = z.object({
    id: z.number(),
    emp_id: z.string(),
    email: z.string().email(),
    employee_full_name: z.string(),
    branch: z.string(),
    status: z.enum(AttendanceStatusChoices),
    attendance_date: z.string(),
    first_clock_in: z.string().datetime({ offset: true }).nullable(),
    first_clock_in_display: z.string().nullable(),
    last_clock_out: z.string().datetime({ offset: true }).nullable(),
    last_clock_out_display: z.string().nullable(),
    scheduled_start_time: z.string().nullable(),
    scheduled_end_time: z.string().nullable(),
    total_hours: z.number(),
    overtime_hours: z.number(),
    break_duration_hours: z.number(),
    total_break_seconds: z.number(),
    punches: z.array(punchSchema),
    is_manually_edited: z.boolean(),
    timestamp: z.string().datetime({ offset: true }),
    last_modified: z.string().datetime({ offset: true }),
});

export type IAttendanceFromAPI = z.infer<typeof attendanceApiSchema>;

export interface ICreateAttendanceRecordRequest {
    employee: number;
    timestamp: string;
    punches?: IPunch[];
    status?: AttendanceStatus;
}

export interface IUpdateAttendanceRecordRequest {
    punches?: IPunch[];
    status?: AttendanceStatus;
    is_manually_edited?: boolean;
}

export interface IClockActionRequest {
    action?: 'clock_in' | 'clock_out';
}

export interface IKioskPunchRequest {
    uid: string;
    action?: 'clock_in' | 'clock_out';
}

export interface IAttendanceStatusResponse {
    employee_details: {
        email: string;
        emp_id: string;
        branch: string;
    };
    current_server_time_dhaka: string;
    is_currently_clocked_in: boolean;
    is_on_break: boolean;
    todays_attendance: IAttendanceFromAPI | null;
    history: IAttendanceFromAPI[];
    message: string;
}

export function transformAttendanceFromAPI(apiData: IAttendanceFromAPI): IAttendance {
    return {
        id: apiData.id,
        empId: apiData.emp_id,
        email: apiData.email,
        employeeFullName: apiData.employee_full_name,
        branch: apiData.branch,
        status: apiData.status,
        attendanceDate: apiData.attendance_date,
        firstClockIn: apiData.first_clock_in,
        firstClockInDisplay: apiData.first_clock_in_display,
        lastClockOut: apiData.last_clock_out,
        lastClockOutDisplay: apiData.last_clock_out_display,
        scheduledStartTime: apiData.scheduled_start_time,
        scheduledEndTime: apiData.scheduled_end_time,
        totalHours: apiData.total_hours,
        overtimeHours: apiData.overtime_hours,
        breakDurationHours: apiData.break_duration_hours,
        totalBreakSeconds: apiData.total_break_seconds,
        punches: apiData.punches,
        isManuallyEdited: apiData.is_manually_edited,
        timestamp: apiData.timestamp,
        lastModified: apiData.last_modified,
    };
}

export function transformAttendanceToAPI(frontendData: Partial<IAttendance>): Partial<IAttendanceFromAPI> {
    return {
        punches: frontendData.punches,
        status: frontendData.status,
        is_manually_edited: frontendData.isManuallyEdited,
    };
}

export function createPunch(type: 'IN' | 'OUT', time?: Date): IPunch {
    const now = time || new Date();
    return {
        type,
        time: now.toISOString(),
    };
}

export function calculateTotalHoursFromPunches(punches: IPunch[]): number {
    let totalSeconds = 0;
    
    for (let i = 0; i < punches.length - 1; i += 2) {
        const inPunch = punches[i];
        const outPunch = punches[i + 1];
        
        if (inPunch.type === 'IN' && outPunch.type === 'OUT') {
            const inTime = new Date(inPunch.time);
            const outTime = new Date(outPunch.time);
            totalSeconds += (outTime.getTime() - inTime.getTime()) / 1000;
        }
    }
    
    return totalSeconds / 3600;
}

export function isCurrentlyClockedIn(punches: IPunch[]): boolean {
    if (punches.length === 0) return false;
    
    const lastPunch = punches[punches.length - 1];
    return lastPunch.type === 'IN';
}

export function getLastClockOutTime(punches: IPunch[]): string | null {
    for (let i = punches.length - 1; i >= 0; i--) {
        if (punches[i].type === 'OUT') {
            return punches[i].time;
        }
    }
    return null;
}

export function getFirstClockInTime(punches: IPunch[]): string | null {
    for (let i = 0; i < punches.length; i++) {
        if (punches[i].type === 'IN') {
            return punches[i].time;
        }
    }
    return null;
}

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

export const parseAPIDatetime = (dateString: string | null): Date | null => {
    if (!dateString) return null;
    return new Date(dateString);
};

export const formatDateForUI = (date: Date | null): string => {
    if (!date) return '';
    return date.toLocaleString();
};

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
    
    return totalSeconds / 3600;
};

export interface PaginatedBranchAttendanceSettingResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: BranchAttendanceSetting[];
}

export interface ValidationErrorResponse {
    detail?: string;
    [key: string]: string[] | string | undefined;
}

export const VALID_DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
] as const;

export interface BranchAttendanceSetting {
    id: number;
    branch: number;
    branch_name: string;
    branch_timezone: string; 
    clock_in_time: string;
    clock_out_time: string;
    off_days: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export const branchAttendanceSettingApiSchema = z.object({
    id: z.number(),
    branch: z.number(),
    branch_name: z.string(),
    branch_timezone: z.string(),
    clock_in_time: z.string(),
    clock_out_time: z.string(),
    off_days: z.string().nullable(),
    is_active: z.boolean(),
    created_at: z.string(),
    updated_at: z.string(),
});

export const paginatedBranchAttendanceSettingSchema = createPaginatedResponseSchema(branchAttendanceSettingApiSchema);

export interface CreateBranchAttendanceSettingRequest {
    branch: number;
    clock_in_time: string;
    clock_out_time: string;
    is_active?: boolean;
    off_days?: string | null;
}

export interface UpdateBranchAttendanceSettingRequest {
    branch?: number;
    clock_in_time?: string;
    clock_out_time?: string;
    is_active?: boolean;
    off_days?: string | null;
}

export const employeeSchema = z.object({
    id: z.number(),
    email: z.string().email(),
    full_name: z.string(),
    first_name: z.string(),
    last_name: z.string(),
    branch_name: z.string(),
});

export const paginatedEmployeeSchema = createPaginatedResponseSchema(employeeSchema);

export type PaginatedEmployeeResponse = z.infer<typeof paginatedEmployeeSchema>;

export const DAY_OF_WEEK_CHOICES = [
    { value: 0, label: "Monday" },
    { value: 1, label: "Tuesday" },
    { value: 2, label: "Wednesday" },
    { value: 3, label: "Thursday" },
    { value: 4, label: "Friday" },
    { value: 5, label: "Saturday" },
    { value: 6, label: "Sunday" },
] as const;

export type DayOfWeek = typeof DAY_OF_WEEK_CHOICES[number]['value'];
export type DayOfWeekLabel = typeof DAY_OF_WEEK_CHOICES[number]['label'];

export const employeeScheduleApiSchema = z.object({
    id: z.number(),
    employee: z.number(),
    employee_full_name: z.string(),
    day_of_week: z.number().refine(val => val >= 0 && val <= 6, {
        message: "Invalid day of the week received from API. Must be between 0 and 6.",
    }).transform(val => val as DayOfWeek),
    start_time: z.string().regex(/^\d{2}:\d{2}:\d{2}$/, "Invalid time format. Use HH:MM:SS."),
    end_time: z.string().regex(/^\d{2}:\d{2}:\d{2}$/, "Invalid time format. Use HH:MM:SS."),
    effective_start_date: z.string().nullable(),
    effective_end_date: z.string().nullable(),
    created_at: z.string(),
    updated_at: z.string(),
});

export type EmployeeSchedule = z.infer<typeof employeeScheduleApiSchema>;

export const paginatedEmployeeScheduleSchema = createPaginatedResponseSchema(employeeScheduleApiSchema);

export type PaginatedEmployeeScheduleResponse = z.infer<typeof paginatedEmployeeScheduleSchema>;

export const createEmployeeScheduleRequestSchema = z.object({
    employee: z.number().min(1, "Employee is required."),
    day_of_week: z.union([
        z.literal(0), z.literal(1), z.literal(2), z.literal(3), 
        z.literal(4), z.literal(5), z.literal(6)
    ]),
    start_time: z.string().min(1, "Start time is required.").regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid time format. Use HH:MM or HH:MM:SS."),
    end_time: z.string().min(1, "End time is required.").regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid time format. Use HH:MM or HH:MM:SS."),
    effective_start_date: z.string().nullable().optional(),
    effective_end_date: z.string().nullable().optional(),
}).superRefine((data, ctx) => {
    if (data.start_time >= data.end_time) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "End time must be after start time.",
            path: ["end_time"],
        });
    }
    if (data.effective_start_date && data.effective_end_date && data.effective_start_date > data.effective_end_date) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Effective end date must be on or after the effective start date.",
            path: ["effective_end_date"],
        });
    }
});

export type CreateEmployeeScheduleRequest = z.infer<typeof createEmployeeScheduleRequestSchema>;

export const updateEmployeeScheduleRequestSchema = z.object({
    employee: z.number().min(1, "Employee is required.").optional(),
    day_of_week: z.union([
        z.literal(0), z.literal(1), z.literal(2), z.literal(3), 
        z.literal(4), z.literal(5), z.literal(6)
    ]).optional(),
    start_time: z.string().min(1, "Start time is required.").regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid time format. Use HH:MM or HH:MM:SS.").optional(),
    end_time: z.string().min(1, "End time is required.").regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid time format. Use HH:MM or HH:MM:SS.").optional(),
    effective_start_date: z.string().nullable().optional(),
    effective_end_date: z.string().nullable().optional(),
}).superRefine((data, ctx) => {
    if (data.start_time && data.end_time && data.start_time >= data.end_time) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "End time must be after start time.",
            path: ["end_time"]
        });
    }
    if (data.effective_start_date && data.effective_end_date && 
        data.effective_start_date > data.effective_end_date) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "End date must be on or after start date.",
            path: ["effective_end_date"]
        });
    }
});

export type UpdateEmployeeScheduleRequest = z.infer<typeof updateEmployeeScheduleRequestSchema>;

export interface EmployeeScheduleListFilter {
    employee?: number;
    day_of_week?: DayOfWeek;
}
