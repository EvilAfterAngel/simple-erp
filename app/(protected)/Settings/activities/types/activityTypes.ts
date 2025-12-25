// app/(protected)/Settings/activities/types/activityTypes.ts
import { z } from 'zod';

export interface UserActivity {
  id: number;
  user: string; // Formatted string: "S I (admin@admin.com) (EMP001)"
  action: string;
  activity_type: string;
  timestamp: string;
  timestamp_dhaka: string;
  extra_data: any | null;
}

// For the API response structure
export interface PaginatedUserActivities {
  count: number;
  next: string | null;
  previous: string | null;
  results: UserActivity[];
}

// For filtering/sorting options
export interface ActivityFilters {
  search?: string;
  user_id?: number;
  activity_type?: string;
  start_date?: string;
  end_date?: string;
  ordering?: string;
}

// Zod schema for validation if needed
export const activityFilterSchema = z.object({
  search: z.string().optional(),
  user_id: z.number().optional(),
  activity_type: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  ordering: z.string().optional(),
});

export type ActivityFilterData = z.infer<typeof activityFilterSchema>;

// Types for parsed user info from the user string
export interface ParsedUserInfo {
  name: string;
  email: string;
  employee_code: string;
  full_string: string;
}

// Types for the export functionality
export interface ActivityExportOptions {
  format: 'csv' | 'pdf' | 'excel';
  start_date?: string;
  end_date?: string;
  include_columns: string[];
}

// Constants for activity types if you want to categorize them
export const ACTIVITY_TYPES = {
  LOGIN: 'login',
  LOGOUT: 'logout',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  APPROVE: 'approve',
  REJECT: 'reject',
  VIEW: 'view',
  EXPORT: 'export',
  IMPORT: 'import',
} as const;

export type ActivityType = typeof ACTIVITY_TYPES[keyof typeof ACTIVITY_TYPES];

// Interface for grouped activities (if you want to show by day)
export interface GroupedActivities {
  date: string;
  activities: UserActivity[];
  count: number;
}

// For the table column definitions
export interface ActivityTableColumn {
  key: keyof UserActivity | 'actions';
  label: string;
  sortable?: boolean;
  filterable?: boolean;
  width?: string;
}

// Default columns for the activities table
export const DEFAULT_ACTIVITY_COLUMNS: ActivityTableColumn[] = [
  { key: 'id', label: 'ID', sortable: true, width: '80px' },
  { key: 'user', label: 'User', sortable: true, filterable: true },
  { key: 'action', label: 'Action', sortable: true, filterable: true },
  { key: 'activity_type', label: 'Type', sortable: true, filterable: true },
  { key: 'timestamp_dhaka', label: 'Time (Dhaka)', sortable: true, width: '180px' },
  { key: 'actions', label: 'Actions', width: '100px' },
];

// For the stats/cards at the top
export interface ActivityStats {
  total_activities: number;
  today_activities: number;
  unique_users: number;
  most_active_user: string;
}

// Pagination interface
export interface ActivityPagination {
  page: number;
  page_size: number;
  total_pages: number;
  total_count: number;
}

// Response for single activity if you need it
export interface SingleActivityResponse {
  activity: UserActivity;
  related_activities?: UserActivity[];
}