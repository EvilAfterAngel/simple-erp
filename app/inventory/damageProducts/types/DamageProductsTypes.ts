
// DamageProductsTypes.ts
import { z } from 'zod';

export const damagedProductSchema = z.object({
    id: z.number().optional(), // Auto-incrementing ID, optional for creation
    created_by: z.number().nullable(), // Assuming CustomUser ID is a number
    product: z.number(), // Product ID
    quantity: z.number().positive().int(),
    reason: z.string(),
    date_occurred: z.string().datetime().optional(), // Defaults to now, optional
    warehouse: z.number().nullable(), // Warehouse ID, nullable
});

export type DamagedProduct = z.infer<typeof damagedProductSchema>;
export type DamagedProductPayload = Omit<DamagedProduct, 'id' | 'date_occurred'>; // Payload for creating/updating

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}
