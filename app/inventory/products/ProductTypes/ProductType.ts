// path: app/inventory/products/ProductTypes/ProductType.ts

import { z } from 'zod';

/**
 * Represents a paginated response from the API.
 * @template T - The type of items in the 'results' array.
 */
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

/**
 * Creates a Zod schema for validating a paginated response, given a schema for the individual items.
 * @param itemSchema - The Zod schema for an individual item in the 'results' array.
 * @returns A Zod schema for a paginated response.
 */
export function createPaginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T) {
    return z.object({
        count: z.number(),
        next: z.string().nullable(),
        previous: z.string().nullable(),
        results: z.array(itemSchema),
    });
}


// --- Helper Schemas for Nested Relationships ---

// Minimal Brand schema for `Product.product_brand` (read-only nested)
export const simpleBrandSchema = z.object({
    id: z.number(),
    brand_name: z.string(),
});
export type SimpleBrand = z.infer<typeof simpleBrandSchema>;

// Minimal Category schema for `Product.product_category` (read-only nested)
export const simpleCategorySchema = z.object({
    id: z.number(),
    category_name: z.string(),
});
export type SimpleCategory = z.infer<typeof simpleCategorySchema>;

// Minimal Product schema for `ProductPrice.product_details` (read-only nested)
export const simpleProductSchema = z.object({
    id: z.number(),
    product_sku: z.string().nullable(),
    product_name: z.string(),
});
export type SimpleProduct = z.infer<typeof simpleProductSchema>;


// --- ProductAttribute Schemas ---

export const productAttributeApiSchema = z.object({
    id: z.number(),
    title: z.string().max(100),
    content: z.string(),
    is_specification: z.boolean(),
    display_order: z.number().int().min(0),
});
export type ProductAttribute = z.infer<typeof productAttributeApiSchema>;

// Payload for creating/updating attributes. ID is optional for updates.
export const productAttributePayloadSchema = productAttributeApiSchema.omit({ id: true }).extend({
    id: z.number().optional(), // ID can be present if updating an existing attribute
});
export type ProductAttributePayload = z.infer<typeof productAttributePayloadSchema>;


// --- ProductImage Schemas ---

export const productImageApiSchema = z.object({
    id: z.number(),
    // DRF ImageField serializes to a URL string
    image: z.string().url(),
    alt_text: z.string().nullable(),
    is_main: z.boolean(),
});
export type ProductImage = z.infer<typeof productImageApiSchema>;

// Payload for uploading/updating an image. `image` is a File for new uploads.
export const productImagePayloadSchema = z.object({
    image: z.instanceof(File).optional(), // Use File object for upload
    alt_text: z.string().nullable().optional(),
    is_main: z.boolean().optional(),
});
export type ProductImagePayload = z.infer<typeof productImagePayloadSchema>;


// --- Main Product Schemas ---

export const productApiSchema = z.object({
    id: z.number(),
    created_by: z.number().nullable(), // User ID
    created_by_email: z.string().nullable(),
    product_sku: z.string().max(100).nullable(),
    product_name: z.string().max(255),
    product_description: z.string().nullable(),
    product_created_at: z.string(), // ISO 8601 datetime string
    product_updated_at: z.string(), // ISO 8601 datetime string

    // Read-only computed properties from Product model
    total_stock_quantity: z.number().int(),
    total_damaged_quantity: z.number().int(),
    total_incoming_quantity: z.number().int(),
    earliest_delivery_date: z.string().nullable(), // YYYY-MM-DD date string
    current_buying_price: z.string().nullable(), // DecimalField serialized as string
    current_selling_price: z.string().nullable(), // DecimalField serialized as string
    main_image_url: z.string().url().nullable(),
    product_price_id: z.number().nullable(), // ID of the latest ProductPrice

    // Nested read-only serializers
    product_brand: simpleBrandSchema,
    product_category: simpleCategorySchema,
    images: z.array(productImageApiSchema),
    attributes: z.array(productAttributeApiSchema),
});
export type Product = z.infer<typeof productApiSchema>;

// Payload for creating a Product
// Note: `unit_cost`, `product_price`, `effective_date` are write-only fields
// in the ProductSerializer for creation.
export const productCreatePayloadSchema = z.object({
    product_sku: z.string().max(100).nullable().optional(),
    product_name: z.string().max(255).min(1, "Product name is required"),
    product_brand_id: z.number().int().min(1, "Brand is required"),
    product_category_id: z.number().int().min(1, "Category is required"),
    product_description: z.string().nullable().optional(),

    // These fields are required for creating a product via the ProductSerializer
    unit_cost: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid unit cost format, expected decimal with up to 2 places"),
    product_price: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid product price format, expected decimal with up to 2 places"),
    effective_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Effective date must be YYYY-MM-DD"),

    // Attributes are also writable directly through the ProductSerializer
    attributes: z.array(productAttributePayloadSchema).optional(),
});
export type ProductCreatePayload = z.infer<typeof productCreatePayloadSchema>;

// Payload for updating a Product (partial update for PATCH)
// Prices are often managed separately or through dedicated price actions.
// ProductSerializer's update method handles attributes but not prices from these fields.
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


// --- ProductPrice Schemas ---

export const productPriceApiSchema = z.object({
    id: z.number(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    product_details: simpleProductSchema, // Nested simple product for display
    unit_cost: z.string(), // DecimalField serialized as string
    product_price: z.string(), // DecimalField serialized as string
    effective_date: z.string(), // YYYY-MM-DD date string
    // 'product' (PrimaryKeyRelatedField) is write_only and not included in API response for read.
});
export type ProductPrice = z.infer<typeof productPriceApiSchema>;

// Payload for creating/updating a ProductPrice
export const productPricePayloadSchema = z.object({
    product: z.number().int().min(1, "Product ID is required"), // The ID of the product
    unit_cost: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid unit cost format, expected decimal with up to 2 places"),
    product_price: z.string().regex(/^\d+(\.\d{1,2})?$/, "Invalid product price format, expected decimal with up to 2 places"),
    effective_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Effective date must be YYYY-MM-DD"),
});
export type ProductPricePayload = z.infer<typeof productPricePayloadSchema>;

export const productPriceUpdatePayloadSchema = productPricePayloadSchema.partial();
export type ProductPriceUpdatePayload = z.infer<typeof productPriceUpdatePayloadSchema>;

export const paginatedProductPriceSchema = createPaginatedResponseSchema(productPriceApiSchema);


// --- DamagedProduct Schemas ---

export const damagedProductApiSchema = z.object({
    id: z.number(),
    created_by: z.number().nullable(),
    created_by_email: z.string().nullable(),
    product: z.number().int(), // ID of the associated product
    quantity: z.number().int().min(1),
    reason: z.string(),
    date_occurred: z.string(), // YYYY-MM-DD date string
    warehouse: z.number().int().nullable(), // ID of the associated warehouse, can be null
});
export type DamagedProduct = z.infer<typeof damagedProductApiSchema>;

// Payload for creating/updating a DamagedProduct
export const damagedProductPayloadSchema = z.object({
    product: z.number().int().min(1, "Product ID is required"),
    quantity: z.number().int().min(1, "Quantity must be at least 1"),
    reason: z.string().min(1, "Reason is required"),
    warehouse: z.number().int().nullable().optional(), // Can be null, optional for update
});
export type DamagedProductPayload = z.infer<typeof damagedProductPayloadSchema>;

export const damagedProductUpdatePayloadSchema = damagedProductPayloadSchema.partial();
export type DamagedProductUpdatePayload = z.infer<typeof damagedProductUpdatePayloadSchema>;

export const paginatedDamagedProductSchema = createPaginatedResponseSchema(damagedProductApiSchema);