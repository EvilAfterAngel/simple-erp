// app/HR-Department/Holidays/GlobalHoliday/types/GlobalHolidayTypes.ts

export interface BaseGlobalHoliday {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  description: string | null;
  is_paid: boolean;
  duration: number;
}

/**
 * Represents a Global Holiday.
 * These are holidays that apply to all employees.
 */
export interface GlobalHoliday extends BaseGlobalHoliday {
  // No additional fields specific to GlobalHoliday beyond BaseGlobalHoliday
}

// --- Paginated Responses ---

/**
 * Structure for paginated responses of Global Holidays.
 */
export interface PaginatedGlobalHolidayResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: GlobalHoliday[];
}

// --- Form Data Types for Creating/Updating ---

/**
 * Data structure for creating or updating a Global Holiday.
 */
export interface GlobalHolidayFormData {
  name: string;
  start_date: string;
  end_date: string;
  description?: string;
  is_paid: boolean;
}

// --- Specific Action Request/Response Types ---

/**
 * Request payload for checking if a global holiday already exists for a given period.
 */
export interface CheckExistingGlobalHolidayRequest {
  date: string;
}

/**
 * Response payload for checking if a global holiday already exists.
 */
export interface CheckExistingGlobalHolidayResponse {
  exists: boolean;
}

/**
 * Response payload for holiday totals, specifically for global holidays.
 */
export type GlobalHolidayTotalsResponse = {
  [year: string]: [number, number];
};