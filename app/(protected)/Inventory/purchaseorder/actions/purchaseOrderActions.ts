// app/(protected)/Inventory/purchaseorder/actions/purchaseOrderActions.ts
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { MinimalSupplier, MinimalWarehouse, PurchaseOrder, PurchaseOrderDetail, HydratedPurchaseOrder, PaginatedResponse } from '../types/purchaseOrderType';
import { Product } from '@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType'; // Assuming product types are here
import { MinimalUser } from '../types/purchaseOrderType'; // Reusing MinimalUser from here

// --- Zod Schemas for API Response Validation ---

const MinimalUserSchema = z.object({
  id: z.number(),
  emp_id: z.string(),
  email: z.string(),
  full_name: z.string(),
});

const MinimalSupplierSchema = z.object({
  id: z.number(),
  supplier_name: z.string(),
  supplier_address: z.string(),
  supplier_telephone_number: z.string(),
  supplier_balance: z.string(),
  total_purchased: z.string(),
  total_paid: z.string(),
  total_due: z.string(),
});

const MinimalWarehouseSchema = z.object({
  id: z.number(),
  warehouse_name: z.string(),
  warehouse_address: z.string(),
  warehouse_telephone_number: z.string(),
});

const ProductSchema = z.object({ // Basic product schema, adjust as needed
  id: z.number(),
  product_sku: z.string().nullable(),
  product_name: z.string(),
  // Add other necessary product fields for display in PO
});

const PurchaseOrderDetailSchema = z.object({
  id: z.number(),
  order: z.number(),
  product: ProductSchema,
  quantity: z.number(),
  unit_cost: z.string(),
  total_price: z.string(),
  due_amount: z.string(),
  discount: z.string(),
  tax: z.string(),
  vat: z.string(),
  subtotal: z.string(),
  payment_type: z.string(),
  payment_status: z.string(),
  is_returned: z.boolean(),
  return_date: z.string().nullable(),
  created_by: MinimalUserSchema,
});

const PurchaseOrderSchema = z.object({
  id: z.number(),
  order_number: z.string(),
  supplier: MinimalSupplierSchema,
  warehouse: MinimalWarehouseSchema,
  order_date: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  status: z.enum(['draft', 'ordered', 'completed', 'cancelled']),
  estimated_delivery_date: z.string().nullable(),
  created_by: MinimalUserSchema,
  total_value: z.string(),
  details: z.array(PurchaseOrderDetailSchema).optional(), // Optional for some API endpoints
});

const PaginatedPurchaseOrderSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(PurchaseOrderSchema),
});


// --- Helper Functions ---
const ensureTrailingSlash = (url: string) => url.endsWith('/') ? url : `${url}/`;

async function handleApiError(response: Response): Promise<never> {
  let errorMessage = `API Error: ${response.status} ${response.statusText}`;
  try {
    const errorData = await response.json();
    if (response.status === 400 && typeof errorData === 'object' && errorData !== null) {
      errorMessage = Object.entries(errorData)
        .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
        .join('; ');
    } else {
      errorMessage = errorData?.detail || JSON.stringify(errorData);
    }
  } catch (e) {
    // If parsing JSON fails, use the default error message
  }
  throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) throw new Error("Authentication failed: No access token.");

  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${accessToken}`);

  if (options.method && options.method !== 'GET' && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint.slice(1) : endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store', // Always re-fetch from API, not Next.js cache
  });

  if (!response.ok) {
    return handleApiError(response);
  }
  
  if (response.status === 204) {
    return response; // No content for successful delete
  }
  
  return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<PaginatedResponse<T>> {
  const url = params ? `${endpoint}?${params.toString()}` : endpoint;
  const response = await apiFetch(url);
  return response.json();
}

async function fetchAllPaginatedResults<T>(
    baseUrl: string,
    initialParams?: URLSearchParams
): Promise<T[]> {
    let allResults: T[] = [];
    let nextUrl: string | null = baseUrl + (initialParams ? `?${initialParams.toString()}` : '');

    while (nextUrl) {
        try {
            const urlToFetch = nextUrl.startsWith(API_BASE_URL)
                ? nextUrl.replace(API_BASE_URL, '')
                : nextUrl;

            const response = await apiFetch(urlToFetch);
            const data = await response.json();

            // Validate the paginated response structure
            const paginatedSchema = z.object({
              results: z.array(z.any()), // We'll validate individual items later
              next: z.string().nullable(),
            });
            const parsedPaginatedData = paginatedSchema.parse(data);


            if (Array.isArray(parsedPaginatedData.results)) {
                allResults = allResults.concat(parsedPaginatedData.results as T[]);
            } else {
                console.warn("Unexpected API response format: 'results' is not an array.", data);
                throw new Error("Unexpected API response format: 'results' is not an array.");
            }
            nextUrl = parsedPaginatedData.next;

        } catch (error) {
            console.error(`Error fetching paginated data from ${nextUrl}:`, error);
            throw error;
        }
    }

    return allResults;
}


async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
  const formattedEndpoint = ensureTrailingSlash(endpoint);
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
}

// --- API Endpoints ---
const PURCHASE_ORDERS_ENDPOINT = 'inventory/purchase-orders/';
const PURCHASE_ORDER_DETAILS_ENDPOINT = 'inventory/purchase-order-details/';


// --- Public API Functions ---

export const getPurchaseOrderById = async (id: number): Promise<PurchaseOrder> => {
    const data = await fetchItemById<PurchaseOrder>(PURCHASE_ORDERS_ENDPOINT, id);
    return PurchaseOrderSchema.parse(data);
};

export const getPurchaseOrderDetailsByPO = async (poId: number): Promise<PurchaseOrderDetail[]> => {
    const params = new URLSearchParams({ order: poId.toString() });
    const data = await fetchAllPaginatedResults<PurchaseOrderDetail>(PURCHASE_ORDER_DETAILS_ENDPOINT, params);
    return z.array(PurchaseOrderDetailSchema).parse(data);
};

export const getProductsByIds = async (productIds: number[]): Promise<Product[]> => {
    // You'll need to implement this based on your product API
    const params = new URLSearchParams();
    productIds.forEach(id => params.append('id', id.toString()));
    
    const response = await apiFetch(`inventory/products/?${params.toString()}`);
    return response.json();
};

export const getHydratedPurchaseOrderForPrint = async (poId: number): Promise<HydratedPurchaseOrder> => {
    try {
        const [poData, poItems] = await Promise.all([
            getPurchaseOrderById(poId),
            getPurchaseOrderDetailsByPO(poId),
        ]);

        // Get unique product IDs from the order items
        const productIds = [...new Set(poItems.map(item => item.product.id))];
        
        // Fetch full product details
        const fullProducts = await getProductsByIds(productIds);
        
        // Create a map for quick lookup
        const productMap = new Map(fullProducts.map(product => [product.id, product]));
        
        // Convert API details to full details with complete product data
        const fullDetails: PurchaseOrderDetail[] = poItems.map(apiDetail => ({
            ...apiDetail,
            product: productMap.get(apiDetail.product.id) || {
                // Fallback if product not found
                id: apiDetail.product.id,
                product_sku: apiDetail.product.product_sku,
                product_name: apiDetail.product.product_name,
                // Add other required Product properties with defaults
                // You'll need to check ProductType.ts for what's required
            } as Product
        }));

        // Convert ApiPurchaseOrder to PurchaseOrder
        const fullPurchaseOrder: PurchaseOrder = {
            ...poData,
            details: [] // Will be added in HydratedPurchaseOrder
        };

        return {
            ...fullPurchaseOrder,
            details: fullDetails
        };
    } catch (error) {
        console.error(`Failed to fetch hydrated data for Purchase Order ID ${poId}:`, error);
        throw new Error(`Failed to load necessary data for printing: ${error instanceof Error ? error.message : String(error)}`);
    }
};

