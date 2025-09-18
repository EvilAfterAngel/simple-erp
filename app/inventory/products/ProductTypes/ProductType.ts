// path: app/inventory/products/ProductTypes/ProductType.ts

import { z } from 'zod';

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().nullable(),
        previous: z.string().nullable(),
        results: z.array(itemSchema),
    });
}

export const simpleBrandSchema = z.object({
    id: z.number(),
    brand_name: z.string(),
});
export type SimpleBrand = z.infer<typeof simpleBrandSchema>;

export const simpleCategorySchema = z.object({
    id: z.number(),
    category_name: z.string(),
});
export type SimpleCategory = z.infer<typeof simpleCategorySchema>;

export const simpleProductSchema = z.object({
    id: z.number(),
    product_sku: z.string().nullable(),
    product_name: z.string(),
});
export type SimpleProduct = z.infer<typeof simpleProductSchema>;

export const productAttributeApiSchema = z.object({
    id: z.number(),
    title: z.string().max(100),
    content: z.string(),
    is_specification: z.boolean(),
    display_order: z.number().int().min(0),
});
export type ProductAttribute = z.infer<typeof productAttributeApiSchema>;

export const productAttributePayloadSchema = productAttributeApiSchema.omit({ id: true }).extend({
    id: z.number().optional(),
});
export type ProductAttributePayload = z.infer<typeof productAttributePayloadSchema>;

export const productImageApiSchema = z.object({
    id: z.number(),
    // DRF ImageField serializes to a URL string
    image: z.string().url(),
    alt_text: z.string().nullable(),
    is_main: z.boolean(),
});
export type ProductImage = z.infer<typeof productImageApiSchema>;

export const productImagePayloadSchema = z.object({
    image: z.instanceof(File).optional(),
    alt_text: z.string().nullable().optional(),
    is_main: z.boolean().optional(),
});
export type ProductImagePayload = z.infer<typeof productImagePayloadSchema>;

export const productApiSchema = z.object({
    id: z.number(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    product_sku: z.string().max(100).nullable(),
    product_name: z.string().max(255),
    product_description: z.string().nullable(),
    product_created_at: z.string(),
    product_updated_at: z.string(),

    total_stock_quantity: z.number().int(),
    total_damaged_quantity: z.number().int(),
    total_incoming_quantity: z.number().int(),
    earliest_delivery_date: z.string().nullable(),
    current_buying_price: z.string().nullable(),
    current_selling_price: z.string().nullable(),
    main_image_url: z.string().url().nullable(),
    product_price_id: z.number().nullable(),
    product_brand: simpleBrandSchema,
    product_category: simpleCategorySchema,
    images: z.array(productImageApiSchema),
    attributes: z.array(productAttributeApiSchema),
});
export type Product = z.infer<typeof productApiSchema>;

export const productCreatePayloadSchema = z.object({
    product_sku: z.string().max(100).nullable().optional(),
    product_name: z.string().max(255).min(1, "Product name is required"),
    product_brand_id: z.number().int().min(1, "Brand is required"),
    product_category_id: z.number().int().min(1, "Category is required"),
    product_description: z.string().nullable().optional(),
    unit_cost: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid unit cost format, expected decimal with up to 2 places"),
    product_price: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid product price format, expected decimal with up to 2 places"),
    effective_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Effective date must be YYYY-MM-DD"),

    attributes: z.array(productAttributePayloadSchema).optional(),
});
export type ProductCreatePayload = z.infer<typeof productCreatePayloadSchema>;

export const productUpdatePayloadSchema = z.object({
    product_sku: z.string().max(100).nullable().optional(),
    product_name: z.string().max(255).min(1, "Product name is required").optional(),
    product_brand_id: z.number().int().min(1, "Brand is required").optional(),
    product_category_id: z.number().int().min(1, "Category is required").optional(),
    product_description: z.string().nullable().optional(),
    attributes: z.array(productAttributePayloadSchema).optional(),
});
export type ProductUpdatePayload = z.infer<typeof productUpdatePayloadSchema>;

export const paginatedProductSchema = createPaginatedResponseSchema(productApiSchema);

export const productPriceApiSchema = z.object({
    id: z.number(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    product_details: simpleProductSchema,
    unit_cost: z.string(),
    product_price: z.string(),
    effective_date: z.string(),
});
export type ProductPrice = z.infer<typeof productPriceApiSchema>;

export const productPricePayloadSchema = z.object({
    product: z.number().int().min(1, "Product ID is required"),
    unit_cost: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid unit cost format, expected decimal with up to 2 places"),
    product_price: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid product price format, expected decimal with up to 2 places"),
    effective_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Effective date must be YYYY-MM-DD"),
});
export type ProductPricePayload = z.infer<typeof productPricePayloadSchema>;

export const productPriceUpdatePayloadSchema = productPricePayloadSchema.partial();
export type ProductPriceUpdatePayload = z.infer<typeof productPriceUpdatePayloadSchema>;

export const paginatedProductPriceSchema = createPaginatedResponseSchema(productPriceApiSchema);

export const damagedProductApiSchema = z.object({
    id: z.number(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    product: z.number().int(),
    quantity: z.number().int().min(1),
    reason: z.string(),
    date_occurred: z.string(),
    warehouse: z.number().int().nullable(),
});
export type DamagedProduct = z.infer<typeof damagedProductApiSchema>;
export const damagedProductPayloadSchema = z.object({
    product: z.number().int().min(1, "Product ID is required"),
    quantity: z.number().int().min(1, "Quantity must be at least 1"),
    reason: z.string().min(1, "Reason is required"),
    warehouse: z.number().int().nullable().optional(),
});
export type DamagedProductPayload = z.infer<typeof damagedProductPayloadSchema>;

export const damagedProductUpdatePayloadSchema = damagedProductPayloadSchema.partial();
export type DamagedProductUpdatePayload = z.infer<typeof damagedProductUpdatePayloadSchema>;

export const paginatedDamagedProductSchema = createPaginatedResponseSchema(damagedProductApiSchema);