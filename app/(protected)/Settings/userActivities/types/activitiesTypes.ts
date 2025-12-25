
/**
 * Defines the structure of the 'extra_data' object.
 * Based on your API response, its values are strings (even if they look like arrays) or null.
 * The entire object itself can also be null.
 */
export type ExtraData = {
    [key: string]: string | null;
} | null;

/**
 * Defines the structure of a single User Activity object from your API.
 */
export interface UserActivity {
    id: number;
    user: string;
    action: string;
    activity_type: string; // It can be 'clock_in', 'clock_out', etc., or an empty string ''
    timestamp: string; // An ISO 8601 date-time string
    extra_data: ExtraData;
}

/**
 * Defines the shape of the paginated API response.
 * Your existing interface is perfect.
 */
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

/**
 * A specific type for the paginated response containing UserActivity objects.
 * This is a good practice for type safety in your data fetching functions.
 */
export type PaginatedUserActivitiesResponse = PaginatedResponse<UserActivity>;