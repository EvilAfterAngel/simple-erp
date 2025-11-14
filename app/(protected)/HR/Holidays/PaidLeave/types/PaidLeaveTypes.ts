// app/HR-Department/Holidays/PaidLeave/types/PaidLeaveTypes.ts

/**
 * Represents a single employee who can be assigned an entitlement.
 * Used for populating dropdowns.
 */
export interface EmployeeListItem {
  id: number;
  email: string;
  full_name: string;
}

/**
 * Represents a Paid Leave entitlement record for an employee for a specific year.
 */
export interface PaidLeave {
  id: number;
  employee: number; // Employee ID
  employee_email: string;
  year: number;
  max_sick_leave: number;
  max_annual_leave: number;
  max_casual_leave: number;
  max_holiday_pay: number;
  max_public_holiday_pay: number;
  carry_over: number;
}

/**
 * Structure for paginated responses of Paid Leave entitlements.
 */
export interface PaginatedPaidLeaveResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: PaidLeave[];
}

/**
 * Data structure for creating or updating a Paid Leave entitlement.
 */
export interface PaidLeaveFormData {
  employee: number | null; // Use number for the employee ID
  year: number;
  max_sick_leave: number;
  max_annual_leave: number;
  max_casual_leave: number;
  max_holiday_pay: number;
  // max_public_holiday_pay is calculated by the backend, so we don't send it.
  carry_over: number;
}