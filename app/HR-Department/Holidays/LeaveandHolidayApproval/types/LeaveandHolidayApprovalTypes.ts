// app/HR-Department/Holidays/LeaveandHolidayApproval/types/LeaveandHolidayApprovalTypes.ts

// --- LEAVE TYPES ---
export interface LeaveRequest {
  id: number;
  employee_email: string;
  leave_type: 'Sick Leave' | 'Annual Leave' | 'Casual Leave' | 'Unpaid Leave';
  start_date: string;
  end_date: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reason: string;
  approved_by_email: string | null;
  duration: number;
}

export interface PaginatedLeaveRequestResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: LeaveRequest[];
}


// --- HOLIDAY TYPES ---
export interface HolidayRequest {
  id: number;
  user_email: string; // Note: the serializer uses 'user_email'
  name: string; // Holiday name, e.g., "Vacation"
  start_date: string;
  end_date: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  description: string | null;
  approved_by_email: string | null;
  duration: number;
  is_paid: boolean;
}

export interface PaginatedHolidayRequestResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: HolidayRequest[];
}


// --- COMBINED & UTILITY TYPES ---

/**
 * A generic type to represent any kind of approval request in the UI.
 * The `request_type` field helps the component render correctly.
 */
export type ApprovalRequest = (
  | (LeaveRequest & { request_type: 'Leave'; employee_email: string; })
  | (HolidayRequest & { request_type: 'Holiday'; employee_email: string; }) // We'll normalize user_email to employee_email
);


/**
 * The structure for paginated responses of the combined approval requests.
 */
export interface PaginatedApprovalRequestResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ApprovalRequest[];
}

/**
 * Represents the statistics for leave and holiday approvals.
 */
export interface ApprovalStatistics {
  pending_leaves: number;
  pending_holidays: number;
  approval_rate: number;
}

/**
 * The payload required to approve or reject any request.
 */
export type SetStatusPayload = {
  action: 'approve' | 'reject';
};