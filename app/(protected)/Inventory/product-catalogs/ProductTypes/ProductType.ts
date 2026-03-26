// app\(protected)\Inventory\product-catalogs\ProductTypes\ProductType.ts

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
    supplier: z.number().optional(),
    supplier_name: z.string().optional(),
    is_active: z.boolean().optional(),
    created_by: z.number().nullable().optional(),
    created_by_email: z.string().nullable().optional(),
    updated_by: z.number().nullable().optional(),
    updated_by_email: z.string().nullable().optional(),
    created_at: z.string().optional(),
    created_at_local: z.string().optional(),
    updated_at: z.string().optional(),
    updated_at_local: z.string().optional(),
    deleted_at: z.string().nullable().optional(),
});
export type SimpleBrand = z.infer<typeof simpleBrandSchema>;

export const simpleCategorySchema = z.object({
    id: z.number(),
    category_name: z.string(),
    is_active: z.boolean().optional(),
    created_by: z.number().nullable().optional(),
    created_by_email: z.string().nullable().optional(),
    updated_by: z.number().nullable().optional(),
    updated_by_email: z.string().nullable().optional(),
    created_at: z.string().optional(),
    created_at_local: z.string().optional(),
    updated_at: z.string().optional(),
    updated_at_local: z.string().optional(),
    deleted_at: z.string().nullable().optional(),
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
    image: z.string().url(),
    alt_text: z.string().nullable(),
    is_main: z.boolean(),
    is_active: z.boolean().optional(),
    created_by: z.number().nullable().optional(),
    created_by_email: z.string().nullable().optional(),
    updated_by: z.number().nullable().optional(),
    updated_by_email: z.string().nullable().optional(),
    created_at: z.string().optional(),
    created_at_local: z.string().optional(),
    updated_at: z.string().optional(),
    updated_at_local: z.string().optional(),
    deleted_at: z.string().nullable().optional(),
});
export type ProductImage = z.infer<typeof productImageApiSchema>;

export const productImagePayloadSchema = z.object({
    image: z.instanceof(File).optional(),
    alt_text: z.string().nullable().optional(),
    is_main: z.boolean().optional(),
});
export type ProductImagePayload = z.infer<typeof productImagePayloadSchema>;

// Updated Product API Schema matching the actual API response
export const productApiSchema = z.object({
    id: z.number(),
    product_sku: z.string().max(100).nullable(),
    product_name: z.string().max(255),
    product_brand: simpleBrandSchema,
    product_category: simpleCategorySchema,
    product_description: z.string().nullable(),
    is_active: z.boolean().optional(),
    
    // Audit fields from API
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    updated_by: z.number().nullable().optional(),
    updated_by_email: z.string().nullable().optional(),
    created_at: z.string(), // ISO datetime string
    created_at_local: z.string().optional(),
    updated_at: z.string(), // ISO datetime string
    updated_at_local: z.string().optional(),
    deleted_at: z.string().nullable().optional(),
    
    // Inventory summary fields
    total_stock_quantity: z.number().int(),
    total_incoming_quantity: z.number().int(),
    earliest_delivery_date: z.string().nullable(),
    total_damaged_quantity: z.number().int(),
    
    // Price fields
    current_buying_price: z.string().nullable(),
    current_selling_price: z.string().nullable(),
    product_price_id: z.number().nullable(),
    
    // Related objects
    images: z.array(productImageApiSchema),
    main_image_url: z.string().url().nullable(),
    attributes: z.array(productAttributeApiSchema),
});
export type Product = z.infer<typeof productApiSchema>;

// Updated Product Create Payload Schema
export const productCreatePayloadSchema = z.object({
    product_sku: z.string().max(100).nullable().optional(),
    product_name: z.string().max(255).min(1, "Product name is required"),
    product_brand_id: z.number().int().min(1, "Brand is required"),
    product_category_id: z.number().int().min(1, "Category is required"),
    product_description: z.string().nullable().optional(),
    
    // Price fields (now required in create)
    unit_cost: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid unit cost format, expected decimal with up to 2 places"),
    product_price: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid product price format, expected decimal with up to 2 places"),
    effective_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Effective date must be YYYY-MM-DD"),

    // Add is_active field (optional, defaults to true on backend)
    is_active: z.boolean().optional(),

    attributes: z.array(productAttributePayloadSchema).optional(),
});
export type ProductCreatePayload = z.infer<typeof productCreatePayloadSchema>;

// Updated Product Update Payload Schema
export const productUpdatePayloadSchema = z.object({
    product_sku: z.string().max(100).nullable().optional(),
    product_name: z.string().max(255).min(1, "Product name is required").optional(),
    product_brand_id: z.number().int().min(1, "Brand is required").optional(),
    product_category_id: z.number().int().min(1, "Category is required").optional(),
    product_description: z.string().nullable().optional(),
    attributes: z.array(productAttributePayloadSchema).optional(),
    is_active: z.boolean().optional(), // Add this line if not already present
});
export type ProductUpdatePayload = z.infer<typeof productUpdatePayloadSchema>;

export const paginatedProductSchema = createPaginatedResponseSchema(productApiSchema);

// Updated Product Price Schema
export const productPriceApiSchema = z.object({
    id: z.number(),
    product: z.number().int(),
    unit_cost: z.string(),
    product_price: z.string(),
    effective_date: z.string(),
    
    // Audit fields
    is_active: z.boolean().optional(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    updated_by: z.number().nullable().optional(),
    updated_by_email: z.string().nullable().optional(),
    created_at: z.string().optional(),
    created_at_local: z.string().optional(),
    updated_at: z.string().optional(),
    updated_at_local: z.string().optional(),
    deleted_at: z.string().nullable().optional(),
    
    // Read-only fields from serializer
    product_name: z.string().optional(),
    product_sku: z.string().nullable().optional(),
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

// Damaged Product Schemas (unchanged)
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

export const productCreateResponseSchema = z.object({
    id: z.number(),
    product_sku: z.string().nullable(),
    product_name: z.string(),
    product_brand: simpleBrandSchema,
    product_category: simpleCategorySchema,
    product_description: z.string().nullable(),
    is_active: z.boolean().optional(),
    
    // Audit fields
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    updated_by: z.number().nullable().optional(),
    updated_by_email: z.string().nullable().optional(),
    created_at: z.string(),
    updated_at: z.string(),
    deleted_at: z.string().nullable().optional(),
    
    // Price fields
    current_buying_price: z.string().nullable(),
    current_selling_price: z.string().nullable(),
    product_price_id: z.number().nullable(),
    
    // Related objects
    images: z.array(productImageApiSchema),
    main_image_url: z.string().url().nullable(),
    attributes: z.array(productAttributeApiSchema),
    
    // Make inventory fields optional since they might not be in create response
    total_stock_quantity: z.number().int().optional(),
    total_incoming_quantity: z.number().int().optional(),
    earliest_delivery_date: z.string().nullable().optional(),
    total_damaged_quantity: z.number().int().optional(),
});
export type ProductCreateResponse = z.infer<typeof productCreateResponseSchema>;