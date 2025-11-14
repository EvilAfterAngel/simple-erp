'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { Stock,StockCreateDto,StockUpdateDto,PaginatedResponse,StockTransfer,StockTransferCreateDto,StockTransferUpdateDto } from '@/app/(protected)/Inventory/stock/types/stock';

async function handleApiError(response: Response): Promise<never> {
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    try {
        const errorData = await response.json();
        if (response.status === 400 && typeof errorData === 'object') {
            errorMessage = Object.entries(errorData)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                .join('; ');
        } else {
            errorMessage = errorData?.detail || JSON.stringify(errorData);
        }
    } catch (e) {
        console.error('Failed to parse error response:', e);
    }
    throw new Error(errorMessage);
}

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);
    headers.set('Accept', 'application/json');

    if (!(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
        cache: 'no-store',
    });

    if (!response.ok) return handleApiError(response);
    return response;
}

export const getStocks = async (params?: Record<string, string>): Promise<PaginatedResponse<Stock>> => {
    let url = 'inventory/stock/';
    if (params) {
        const query = new URLSearchParams(params).toString();
        if (query) {
            url += `?${query}`;
        }
    }
        
    const response = await apiFetch(url);
    return response.json();
};

export const getStockById = async (id: number): Promise<Stock> => {
    const response = await apiFetch(`inventory/stock/${id}/`);
    return response.json();
};

export const createStock = async (data: StockCreateDto): Promise<Stock> => {
    const response = await apiFetch('inventory/stock/', {
        method: 'POST',
        body: JSON.stringify(data)
    });
    revalidatePath('/inventory');
    return response.json();
};

export const updateStock = async (id: number, data: StockUpdateDto): Promise<Stock> => {
    const response = await apiFetch(`inventory/stock/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(data)
    });
    revalidatePath('/inventory');
    revalidatePath(`/inventory/${id}`);
    return response.json();
};

export const deleteStock = async (id: number): Promise<void> => {
    await apiFetch(`inventory/stock/${id}/`, { method: 'DELETE' });
    revalidatePath('/inventory');
};

const STOCK_TRANSFER_ENDPOINT = 'inventory/stock-transfers/';

export const getStockTransfers = async (params?: URLSearchParams): Promise<PaginatedResponse<StockTransfer>> => {
    let url = STOCK_TRANSFER_ENDPOINT;
    if (params && params.toString()) {
        url += `?${params.toString()}`;
    }
    const response = await apiFetch(url);
    return response.json();
};

export const getStockTransferById = async (id: number): Promise<StockTransfer> => {
    const response = await apiFetch(`${STOCK_TRANSFER_ENDPOINT}${id}/`);
    return response.json();
};

export const createStockTransfer = async (data: StockTransferCreateDto): Promise<StockTransfer> => {
    const response = await apiFetch(STOCK_TRANSFER_ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(data)
    });
    revalidatePath('/inventory/stock-transfers');
    return response.json();
};

export const updateStockTransfer = async (id: number, data: StockTransferUpdateDto): Promise<StockTransfer> => {
    const response = await apiFetch(`${STOCK_TRANSFER_ENDPOINT}${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(data)
    });
    revalidatePath('/inventory/stock-transfers');
    revalidatePath(`/inventory/stock-transfers/${id}`);
    return response.json();
};

export const deleteStockTransfer = async (id: number): Promise<void> => {
    await apiFetch(`${STOCK_TRANSFER_ENDPOINT}${id}/`, { method: 'DELETE' });
    revalidatePath('/inventory/stock-transfers');
};