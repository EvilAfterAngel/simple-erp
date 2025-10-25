// app\Settings\access_control\types\ACTypes.ts
import { z } from "zod";

export interface UIAccessRule {
  id: number;
  name: string;
  group: number;
  group_name: string;
  department?: number | null;
  department_name?: string | null;
  route_pattern: string[];
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export interface UIAccessRuleCreate {
  name: string;
  group: number;
  department?: number | null;
  route_pattern: string[];
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export interface UIAccessRuleUpdate extends Partial<UIAccessRuleCreate> {
  id: number;
}

export interface UIAccessRuleListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: UIAccessRule[];
}

export interface UIAccessRuleFilter {
  group?: number;
  department?: number;
  search?: string;
}

export interface UIAccessRuleFormData {
  name: string;
  group: number | '';
  department: number | '' | null;
  route_pattern: string[];
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export interface GroupOption {
  id: number;
  name: string;
}

export interface DepartmentOption {
  id: number;
  department_name: string;
}

export interface RoutePermission {
  hasAccess: boolean;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
}

export interface UserPermissions {
  [routePattern: string]: RoutePermission;
}

// Add these new interfaces for dynamic data
export interface Group {
  id: number;
  name: string;
}

export interface Department {
  id: number;
  department_name: string;
}

export const ACCESS_CONTROL_CONSTANTS = {
  WILDCARD: '*',
  ROOT: '/',
  DASHBOARD: '/dashboard',
  USERS: '/users/*',
  SETTINGS: '/settings/*',
} as const;

export interface AccessControlContextType {
  userPermissions: UserPermissions;
  hasAccess: (route: string) => boolean;
  getRoutePermissions: (route: string) => RoutePermission | undefined;
  isLoading: boolean;
  refetch: () => void;
}

export interface UIAccessRuleValidationErrors {
  name?: string[];
  group?: string[];
  department?: string[];
  route_pattern?: string[];
  can_create?: string[];
  can_edit?: string[];
  can_delete?: string[];
  non_field_errors?: string[];
}

export const uiAccessRuleApiSchema = z.object({
    id: z.number(),
    name: z.string(),
    group: z.number(),
    group_name: z.string(),
    department: z.number().nullable(),
    department_name: z.string().nullable(),
    route_pattern: z.array(z.string()),
    can_create: z.boolean(),
    can_edit: z.boolean(),
    can_delete: z.boolean(),
});

export const paginatedUIAccessRuleSchema = z.object({
    count: z.number(),
    next: z.string().nullable(),
    previous: z.string().nullable(),
    results: z.array(uiAccessRuleApiSchema),
});