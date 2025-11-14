import { z } from 'zod';

/**
 * Creates a Zod schema for a standard paginated API response.
 * @param itemSchema The Zod schema for an individual item in the 'results' array.
 */
export function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().url().nullable(),
        previous: z.string().url().nullable(),
        results: z.array(itemSchema),
    });
}

/**
 * Represents a paginated response from the API.
 * @template T The type of items in the 'results' array.
 */
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export const kioskDeviceSchema = z.object({
    id: z.number(),
    branch: z.number().nullable(),
    branch_name: z.string().optional().nullable(),
    name: z.string().min(1, 'Name is required'),
    api_key: z.string(),
    is_active: z.boolean(),
    created_at: z.string(),
});
export type KioskDevice = z.infer<typeof kioskDeviceSchema>;

export const kioskDeviceFormSchema = z.object({
    name: z.string().min(3, { message: 'Device name must be at least 3 characters long.' }),
    branch: z.number({
        invalid_type_error: "That's not a valid branch ID.",
    })
    .refine((val) => val !== 0, { message: 'Please select a branch.', path: ['branch'] }),
    is_active: z.boolean().default(true),
})
.required({
    name: true,
    branch: true,
});

export type KioskDeviceCreatePayload = z.infer<typeof kioskDeviceFormSchema>;