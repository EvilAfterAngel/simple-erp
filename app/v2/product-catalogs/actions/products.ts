// path: app/inventory/products/actions/products.ts

'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import * as T from '../ProductTypes/ProductType';
import { createPaginatedResponseSchema } from '../ProductTypes/ProductType';

const ensureTrailingSlash = (url: string) => (url.endsWith('/') ? url : `${url}/`);

async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    let errorData;

    try {
        errorData = await response.json();

        if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
            errorMessage = Object.entries(errorData)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                .join('; ');
        } else {
            errorMessage = errorData?.detail || JSON.stringify(errorData);
        }
    } catch (e) {
        errorData = `Failed to parse error response: ${e}`;
    }

    console.error("API Error:", {
        url: response.url,
        status: response.status,
        statusText: response.statusText,
        errorMessage,
        errorData
    });

    throw new Error(errorMessage);
}

async function apiFetch(urlOrEndpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();

    if (!accessToken) {
        throw new Error("Authentication failed: No access token.");
    }

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const url = urlOrEndpoint.startsWith('http')
        ? urlOrEndpoint
        : `${API_BASE_URL}${urlOrEndpoint.startsWith('/') ? urlOrEndpoint.slice(1) : urlOrEndpoint}`;

    const response = await fetch(url, {
        ...options,
        headers,
        cache: 'no-store'
    });

    if (!response.ok) {
        return handleApiError(response);
    }
    return response.status === 204 ? response : response;
}
type FullPaginatedResponse<T> = {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

async function fetchPaginatedData<T extends z.ZodTypeAny>(
    endpoint: string,
    itemSchema: T,
    queryParams?: { [key: string]: string | number }
): Promise<FullPaginatedResponse<z.infer<T>>> {
    const params = new URLSearchParams();
    if (queryParams) {
        Object.entries(queryParams).forEach(([key, value]) => {
            params.append(key, String(value));
        });
    }
    const response = await apiFetch(`${endpoint}?${params.toString()}`);
    const jsonData = await response.json();
    const paginatedSchema = createPaginatedResponseSchema(itemSchema);
    const parsedData = paginatedSchema.parse(jsonData);
    return { 
        results: parsedData.results, 
        count: parsedData.count,
        next: parsedData.next,
        previous: parsedData.previous,
    };
}

async function fetchAllPaginatedData<T extends z.ZodTypeAny>(
    baseUrl: string,
    itemSchema: T,
    initialParams?: URLSearchParams
): Promise<z.infer<T>[]> {
    let allResults: z.infer<T>[] = [];
    let nextUrl: string | null = baseUrl + (initialParams ? `?${initialParams.toString()}` : '');
    const paginatedSchema = createPaginatedResponseSchema(itemSchema);

    while (nextUrl) {
        try {
            const response = await apiFetch(nextUrl);
            const jsonData = await response.json();
            const data = paginatedSchema.parse(jsonData);

            if (!Array.isArray(data.results)) {
                console.warn("Unexpected API response format: 'results' is not an array. Full response:", data);
                throw new Error("Unexpected API response format: 'results' is not an array.");
            }

            allResults = allResults.concat(data.results);
            nextUrl = data.next;
        } catch (error) {
            console.error("Error fetching all paginated data:", error);
            throw error;
        }
    }
    return allResults;
}

async function fetchItemById<T extends z.ZodTypeAny>(endpoint: string, id: number, schema: T): Promise<z.infer<T>> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    const response = await apiFetch(`${formattedEndpoint}${id}/`);
    const jsonData = await response.json();
    return schema.parse(jsonData);
}

async function createItem<PayloadType extends z.ZodTypeAny, ResponseType extends z.ZodTypeAny>(
    endpoint: string,
    data: z.infer<PayloadType> | FormData,
    payloadSchema: PayloadType,
    responseSchema: ResponseType,
    revalidationPaths: string[] = [],
    isFormData: boolean = false
): Promise<z.infer<ResponseType>> {
    let body: BodyInit;

    if (isFormData) {
        if (data instanceof FormData) {
            body = data;
        } else {
            const validatedData = payloadSchema.parse(data);
            const formData = new FormData();
            for (const key in validatedData) {
                const value = (validatedData as any)[key];
                if (value !== undefined && value !== null) {
                    if (value instanceof File) {
                        formData.append(key, value, value.name);
                    } else if (typeof value === 'boolean') {
                        formData.append(key, value ? 'true' : 'false');
                    } else if (Array.isArray(value) || (typeof value === 'object' && !Array.isArray(value) && !(value instanceof File))) {
                        formData.append(key, JSON.stringify(value));
                    } else {
                        formData.append(key, String(value));
                    }
                }
            }
            body = formData;
        }
    } else {
        const validatedData = payloadSchema.parse(data);
        body = JSON.stringify(validatedData);
    }

    const response = await apiFetch(endpoint, {
        method: 'POST',
        body: body,
    });
    const jsonData = await response.json();
    const result = responseSchema.parse(jsonData);
    revalidationPaths.forEach(path => revalidatePath(path));
    return result;
}

async function updateItem<PayloadType extends z.ZodTypeAny, ResponseType extends z.ZodTypeAny>(
    endpoint: string,
    id: number,
    data: z.infer<PayloadType>,
    payloadSchema: PayloadType,
    responseSchema: ResponseType,
    revalidationPaths: string[] = [],
    isFormData: boolean = false
): Promise<z.infer<ResponseType>> {
    const validatedData = payloadSchema.parse(data);
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    let body: BodyInit;

    if (isFormData) {
        const formData = new FormData();
        for (const key in validatedData) {
            const value = (validatedData as any)[key];
            if (value !== undefined && value !== null) {
                if (value instanceof File) {
                    formData.append(key, value, value.name);
                } else if (typeof value === 'boolean') {
                    formData.append(key, value ? 'true' : 'false');
                } else if (Array.isArray(value) || (typeof value === 'object' && !Array.isArray(value) && !(value instanceof File))) {
                    formData.append(key, JSON.stringify(value));
                }
                else {
                    formData.append(key, String(value));
                }
            }
        }
        body = formData;
    } else {
        body = JSON.stringify(validatedData);
    }

    const response = await apiFetch(`${formattedEndpoint}${id}/`, {
        method: 'PATCH',
        body: body,
    });
    const jsonData = await response.json();
    const result = responseSchema.parse(jsonData);
    revalidationPaths.forEach(path => revalidatePath(path));
    return result;
}

async function deleteItem(endpoint: string, id: number, revalidationPaths: string[] = []): Promise<void> {
    const formattedEndpoint = ensureTrailingSlash(endpoint);
    await apiFetch(`${formattedEndpoint}${id}/`, { method: 'DELETE' });
    revalidationPaths.forEach(path => revalidatePath(path));
}

const PRODUCT_BASE_ENDPOINT = 'inventory/products/';
const PRODUCT_REVALIDATION_PATHS = ['/inventory/products', '/inventory/products/[id]', '/inventory/dashboard'];

export const getProducts = async (queryParams?: { [key: string]: string | number }): Promise<FullPaginatedResponse<T.Product>> => { 
    try {
        console.log("getProducts - queryParams:", queryParams);
        return await fetchPaginatedData(PRODUCT_BASE_ENDPOINT, T.productApiSchema, queryParams);
    } catch (error) {
        console.error("getProducts - Error:", error);
        throw error;
    }
};

export const getAllProducts = async (): Promise<T.Product[]> => {
  try {
    // Request 200 products per page instead of 10
    const response = await getProducts({ page_size: 200 });
    return response.results;
  } catch (error) {
    console.error("getAllProducts - Error:", error);
    throw error;
  }
};

export const getAllProductsOptimized = async (): Promise<T.Product[]> => {
  try {
    const response = await apiFetch('inventory/products/all/');
    const jsonData = await response.json();
    return z.array(T.productApiSchema).parse(jsonData);
  } catch (error) {
    console.error("getAllProductsOptimized - Error:", error);
    throw error;
  }
};

export const getProduct = async (id: number): Promise<T.Product> => {
    try {
        return await fetchItemById(PRODUCT_BASE_ENDPOINT, id, T.productApiSchema);
    } catch (error) {
        console.error(`Error fetching product ${id}:`, error);
        throw new Error(`Failed to fetch product: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const createProduct = async (data: T.ProductCreatePayload): Promise<T.Product> => {
    const result = await createItem(
        PRODUCT_BASE_ENDPOINT,
        data,
        T.productCreatePayloadSchema,
        T.productApiSchema,
        PRODUCT_REVALIDATION_PATHS
    );
    revalidatePath(`/inventory/products/${result.id}`);
    return result;
};

export const updateProduct = async (id: number, data: T.ProductUpdatePayload): Promise<T.Product> => {
    const result = await updateItem(
        PRODUCT_BASE_ENDPOINT,
        id,
        data,
        T.productUpdatePayloadSchema,
        T.productApiSchema,
        PRODUCT_REVALIDATION_PATHS
    );
    revalidatePath(`/inventory/products/${id}`);
    return result;
};

export const deleteProduct = async (id: number): Promise<void> => {
    await deleteItem(PRODUCT_BASE_ENDPOINT, id, PRODUCT_REVALIDATION_PATHS);
};

const getProductImageEndpoint = (productId: number) => `inventory/products/${productId}/images/`;
const PRODUCT_IMAGE_REVALIDATION_PATHS = ['/inventory/products/[id]', '/inventory/products', '/inventory/dashboard'];

export const getProductImages = async (productId: number): Promise<T.ProductImage[]> => {
    try {
        const response = await apiFetch(getProductImageEndpoint(productId));
        const jsonData = await response.json();
        const parsedData = z.array(T.productImageApiSchema).parse(jsonData);
        return parsedData;
    } catch (error) {
        console.error(`Error fetching images for product ${productId}:`, error);
        throw new Error(`Failed to fetch product images: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const uploadProductImage = async (productId: number, data: T.ProductImagePayload): Promise<T.ProductImage> => {
    const result = await createItem(
        getProductImageEndpoint(productId),
        data,
        T.productImagePayloadSchema,
        T.productImageApiSchema,
        PRODUCT_IMAGE_REVALIDATION_PATHS,
        true
    );
    return result;
};

export const updateProductImage = async (productId: number, imageId: number, data: T.ProductImagePayload): Promise<T.ProductImage> => {
    const result = await updateItem(
        getProductImageEndpoint(productId),
        imageId,
        data,
        T.productImagePayloadSchema,
        T.productImageApiSchema,
        PRODUCT_IMAGE_REVALIDATION_PATHS,
        true
    );
    return result;
};

export const deleteProductImage = async (productId: number, imageId: number): Promise<void> => {
    await deleteItem(getProductImageEndpoint(productId), imageId, PRODUCT_IMAGE_REVALIDATION_PATHS);
};

const PRODUCT_PRICE_ENDPOINT = 'inventory/product-prices/';
const PRODUCT_PRICE_REVALIDATION_PATHS = ['/inventory/products', '/inventory/products/[id]', '/inventory/product-prices', '/inventory/dashboard'];

export const getProductPrices = async (queryParams?: { [key: string]: string | number }): Promise<{ results: T.ProductPrice[]; count: number }> => {
    try {
        return await fetchPaginatedData(PRODUCT_PRICE_ENDPOINT, T.productPriceApiSchema, queryParams);
    } catch (error) {
        console.error("getProductPrices - Error:", error);
        throw error;
    }
};

export const getProductPriceById = async (id: number): Promise<T.ProductPrice> => {
    try {
        return await fetchItemById(PRODUCT_PRICE_ENDPOINT, id, T.productPriceApiSchema);
    } catch (error) {
        console.error(`Error fetching product price ${id}:`, error);
        throw new Error(`Failed to fetch product price: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const createProductPrice = async (data: T.ProductPricePayload): Promise<T.ProductPrice> => {
    const result = await createItem(
        PRODUCT_PRICE_ENDPOINT,
        data,
        T.productPricePayloadSchema,
        T.productPriceApiSchema,
        PRODUCT_PRICE_REVALIDATION_PATHS
    );
    revalidatePath(`/inventory/products/${data.product}`);
    return result;
};

export const updateProductPrice = async (id: number, data: T.ProductPriceUpdatePayload): Promise<T.ProductPrice> => {
    const result = await updateItem(
        PRODUCT_PRICE_ENDPOINT,
        id,
        data,
        T.productPriceUpdatePayloadSchema,
        T.productPriceApiSchema,
        PRODUCT_PRICE_REVALIDATION_PATHS
    );
    if (data.product) {
        revalidatePath(`/inventory/products/${data.product}`);
    } else if (result.product_details?.id) {
        revalidatePath(`/inventory/products/${result.product_details.id}`);
    }
    return result;
};

export const deleteProductPrice = async (id: number): Promise<void> => {
    await deleteItem(PRODUCT_PRICE_ENDPOINT, id, PRODUCT_PRICE_REVALIDATION_PATHS);
};

const DAMAGED_PRODUCT_ENDPOINT = 'inventory/damaged-products/';
const DAMAGED_PRODUCT_REVALIDATION_PATHS = ['/inventory/damaged-products', '/inventory/products', '/inventory/products/[id]', '/inventory/dashboard'];

export const getDamagedProducts = async (queryParams?: { [key: string]: string | number }): Promise<{ results: T.DamagedProduct[]; count: number }> => {
    try {
        return await fetchPaginatedData(DAMAGED_PRODUCT_ENDPOINT, T.damagedProductApiSchema, queryParams);
    } catch (error) {
        console.error("getDamagedProducts - Error:", error);
        throw error;
    }
};

export const getDamagedProductById = async (id: number): Promise<T.DamagedProduct> => {
    try {
        return await fetchItemById(DAMAGED_PRODUCT_ENDPOINT, id, T.damagedProductApiSchema);
    } catch (error) {
        console.error(`Error fetching damaged product ${id}:`, error);
        throw new Error(`Failed to fetch damaged product: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export const createDamagedProduct = async (data: T.DamagedProductPayload): Promise<T.DamagedProduct> => {
    const result = await createItem(
        DAMAGED_PRODUCT_ENDPOINT,
        data,
        T.damagedProductPayloadSchema,
        T.damagedProductApiSchema,
        DAMAGED_PRODUCT_REVALIDATION_PATHS
    );
    revalidatePath(`/inventory/damaged-products/${result.id}`);
    revalidatePath(`/inventory/products/${result.product}`);
    return result;
};

export const updateDamagedProduct = async (id: number, data: T.DamagedProductUpdatePayload): Promise<T.DamagedProduct> => {
    const result = await updateItem(
        DAMAGED_PRODUCT_ENDPOINT,
        id,
        data,
        T.damagedProductUpdatePayloadSchema,
        T.damagedProductApiSchema,
        DAMAGED_PRODUCT_REVALIDATION_PATHS
    );
    revalidatePath(`/inventory/damaged-products/${id}`);
    revalidatePath(`/inventory/products/${result.product}`);
    return result;
};

export const deleteDamagedProduct = async (id: number): Promise<void> => {
    await deleteItem(DAMAGED_PRODUCT_ENDPOINT, id, DAMAGED_PRODUCT_REVALIDATION_PATHS);
};