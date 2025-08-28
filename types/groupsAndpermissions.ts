// src/types/groupsAndPermissions.ts

/**
 * Represents a permission in the system.
 */
export interface Permission {
  id: number; // Unique identifier for the permission
  name: string; // Human-readable name of the permission
  codename: string; // Machine-readable code for the permission
  content_type?: string; // Optional: The content type associated with the permission
  category?: string; // Optional: Category for grouping permissions in the UI
}

/**
 * Represents a group with minimal data (e.g., for listing groups).
 */
export interface Group {
  id: number; // Unique identifier for the group
  name: string; // Name of the group
  permissions: number[]; // Array of permission IDs associated with the group
}

/**
 * Represents a group with full permission details (e.g., for detailed views).
 */
export interface GroupWithFullPermissions {
  id: number; // Unique identifier for the group
  name: string; // Name of the group
  permissions: Permission[]; // Array of full permission objects associated with the group
}

/**
 * Represents detailed information about a group.
 */
export interface GroupDetails {
  id: number; // Unique identifier for the group
  name: string; // Name of the group
  description?: string; // Optional: Description of the group
  permissions: Permission[]; // Array of full permission objects associated with the group
}

/**
 * Represents the response for a list of groups.
 */
export type GroupListResponse = Group[];

/**
 * Represents the request payload for creating a new group.
 */
export interface CreateGroupRequest {
  name: string; // Name of the group
  permissions: number[]; // Array of permission IDs to associate with the group
}

/**
 * Represents the request payload for updating an existing group.
 */
export interface UpdateGroupRequest {
  name?: string; // Optional: New name for the group
  permissions?: number[]; // Optional: Array of permission IDs to update for the group
}

/**
 * Represents the response for a list of permissions grouped by category.
 */
export interface PermissionsResponse {
  permissions: Record<string, Permission[]>; // Permissions grouped by category
}

/**
 * Represents a permission with an explicit category (for UI grouping).
 */
export interface PermissionWithCategory extends Permission {
  category: string; // Explicit category for grouping permissions in the UI
}

/**
 * Represents the data required to update a group's permissions.
 */
export interface GroupUpdateData {
  permissions: number[]; // Array of permission IDs to update for the group
}