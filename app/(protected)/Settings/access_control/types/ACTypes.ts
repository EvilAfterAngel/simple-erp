import { z } from "zod";

export interface UIAccessRule {
  id: number;
  name: string;
  group: number;
  group_name: string;
  department?: number | null;
  department_name?: string | null;
  route_patterns: string[];
}

export interface UIAccessRuleCreate {
  name: string;
  group: number;
  department?: number | null;
  route_patterns: string[];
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
  route_patterns: string[];
}

export interface Group {
  id: number;
  name: string;
}

export interface Department {
  id: number;
  department_name: string;
}

export interface RoutePermission {
  hasAccess: boolean;
}

export interface UserPermissions {
  [routePattern: string]: RoutePermission;
}

// UPDATED: Fixed MyUIPermissionsResponse to match what your API returns
export interface MyUIPermissionsResponse {
  is_superuser: boolean;
  allowed_routes: string[];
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
  route_patterns?: string[];
  non_field_errors?: string[];
}

export const uiAccessRuleApiSchema = z.object({
    id: z.number(),
    name: z.string(),
    group: z.number(),
    group_name: z.string(),
    department: z.number().nullable(),
    department_name: z.string().nullable(),
    route_patterns: z.array(z.string()),
}).transform((data) => ({
    ...data,
    route_patterns: Array.isArray(data.route_patterns) 
        ? data.route_patterns 
        : [data.route_patterns].filter(Boolean)
}));

export const paginatedUIAccessRuleSchema = z.object({
    count: z.number(),
    next: z.string().nullable(),
    previous: z.string().nullable(),
    results: z.array(uiAccessRuleApiSchema),
});