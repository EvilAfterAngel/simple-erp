// app/(protected)/Settings/locations/types/locationTypes.ts
import { z } from 'zod';

// Main interface matching your API response
export interface UserLocation {
  id: number;
  user: number; // User ID (based on your API response: "user": 1)
  latitude: number | null;
  longitude: number | null;
  city: string | null;
  region: string | null;
  timestamp: string;
  ip: string;
  postal: string | null;
  org: string | null; // Organization/ISP
}

// Extended interface with user details (if you want to join user data)
export interface UserLocationWithDetails extends UserLocation {
  user_email?: string;
  user_name?: string;
  employee_code?: string;
}

// For the API response structure
export interface PaginatedUserLocations {
  count: number;
  next: string | null;
  previous: string | null;
  results: UserLocation[];
}

// For filtering/sorting options
export interface LocationFilters {
  search?: string;
  user_id?: number;
  ip?: string;
  city?: string;
  region?: string;
  start_date?: string;
  end_date?: string;
  has_coordinates?: boolean; // Filter locations with/without lat/long
  ordering?: string;
}

// Zod schema for validation
export const locationFilterSchema = z.object({
  search: z.string().optional(),
  user_id: z.number().optional(),
  ip: z.string().optional(),
  city: z.string().optional(),
  region: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  has_coordinates: z.boolean().optional(),
  ordering: z.string().optional(),
});

export type LocationFilterData = z.infer<typeof locationFilterSchema>;

// Types for map visualization
export interface LocationPoint {
  id: number;
  latitude: number;
  longitude: number;
  user_id: number;
  user_name?: string;
  city?: string;
  region?: string;
  timestamp: string;
  ip: string;
}

// For grouped locations (by user, by day, etc.)
export interface GroupedLocations {
  user_id: number;
  user_name?: string;
  locations: UserLocation[];
  total_logins: number;
  first_seen: string;
  last_seen: string;
  locations_with_coords: number;
}

export interface DailyLocations {
  date: string;
  locations: UserLocation[];
  unique_users: number;
  total_logins: number;
}

// For the table column definitions
export interface LocationTableColumn {
  key: keyof UserLocation | 'user_details' | 'actions';
  label: string;
  sortable?: boolean;
  filterable?: boolean;
  width?: string;
}

// Default columns for the locations table
export const DEFAULT_LOCATION_COLUMNS: LocationTableColumn[] = [
  { key: 'id', label: 'ID', sortable: true, width: '80px' },
  { key: 'user', label: 'User ID', sortable: true, width: '100px' },
  { key: 'user_details', label: 'User Details', width: '200px' },
  { key: 'ip', label: 'IP Address', sortable: true, filterable: true, width: '150px' },
  { key: 'city', label: 'City', sortable: true, filterable: true },
  { key: 'region', label: 'Region', sortable: true, filterable: true },
  { key: 'timestamp', label: 'Login Time', sortable: true, width: '180px' },
  { key: 'actions', label: 'Actions', width: '100px' },
];

// For the stats/cards at the top
export interface LocationStats {
  total_locations: number;
  today_locations: number;
  unique_users: number;
  unique_cities: number;
  unique_ips: number;
  locations_with_coords: number;
}

// Geolocation data structure
export interface GeolocationData {
  ip: string;
  city: string;
  region: string;
  country: string;
  loc: string; // "latitude,longitude"
  postal: string;
  timezone: string;
  org: string;
}

// Response for location map data
export interface LocationMapData {
  locations: LocationPoint[];
  bounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  center?: {
    lat: number;
    lng: number;
  };
}

// Pagination interface
export interface LocationPagination {
  page: number;
  page_size: number;
  total_pages: number;
  total_count: number;
}

// Response for single location
export interface SingleLocationResponse {
  location: UserLocation;
  user_info?: {
    email: string;
    name: string;
    employee_code: string;
  };
  previous_locations?: UserLocation[];
}

// For IP analysis
export interface IPAnalysis {
  ip: string;
  total_logins: number;
  first_seen: string;
  last_seen: string;
  users: number[];
  city?: string;
  region?: string;
  org?: string;
  is_suspicious?: boolean;
  risk_level?: 'low' | 'medium' | 'high';
}