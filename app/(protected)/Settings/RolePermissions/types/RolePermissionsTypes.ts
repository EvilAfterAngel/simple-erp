// app/RolePermissions/types/RolePermissionsTypes.ts

import { z } from 'zod';

export function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({
    count: z.number(),
    next: z.string().url().nullable(),
    previous: z.string().url().nullable(),
    results: z.array(itemSchema),
  });
}

export const permissionSchema = z.object({
  id: z.number(),
  name: z.string(),
  codename: z.string(),
});

export const groupWithPermissionsSchema = z.object({
  id: z.number(),
  name: z.string(),
  permissions: z.array(permissionSchema),
});

export const paginatedPermissionsSchema = createPaginatedResponseSchema(permissionSchema);

export const paginatedGroupsWithPermissionsSchema =
  createPaginatedResponseSchema(groupWithPermissionsSchema);

export const rolePayloadSchema = z.object({
  name: z.string().min(1, "Role name cannot be empty."),
  permissions: z.array(z.number()).default([]),
});

export const partialRolePayloadSchema = rolePayloadSchema.partial();

// Helper function to extract model name from permission
export const extractPermissionInfo = (permission: Permission): { action: string; model: string } => {
    const parts = permission.name.split(' ');
    // "Can add log entry" -> action: "add", model: "log entry"
    return {
        action: parts[1], // add, change, delete, view
        model: parts.slice(2).join(' ')
    };
};

// Schema for categorized permissions
export const categorizedPermissionsSchema = z.record(z.string(), z.array(permissionSchema));

// Type for categorized permissions
export type CategorizedPermissions = z.infer<typeof categorizedPermissionsSchema>;

// Function to categorize permissions
export const categorizePermissions = (permissions: Permission[]): Record<string, Permission[]> => {
    const categories: Record<string, Permission[]> = {};
    
    permissions.forEach(permission => {
        const { model } = extractPermissionInfo(permission);
        
        if (!categories[model]) {
            categories[model] = [];
        }
        
        categories[model].push(permission);
    });
    
    return categories;
};

// Base types (place these at the end to avoid hoisting issues)
export type Permission = z.infer<typeof permissionSchema>;
export type GroupWithPermissions = z.infer<typeof groupWithPermissionsSchema>;
export type PaginatedPermissionsResponse = z.infer<typeof paginatedPermissionsSchema>;
export type PaginatedGroupsResponse = z.infer<typeof paginatedGroupsWithPermissionsSchema>;
export type RolePayload = z.infer<typeof rolePayloadSchema>;
export type PartialRolePayload = z.infer<typeof partialRolePayloadSchema>;