// app\(protected)\Inventory\stock\actions\stock.ts
'use server';

import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';
import { 
  Stock, 
  StockCreateDto, 
  StockUpdateDto, 
  PaginatedResponse, 
  StockTransfer, 
  StockTransferCreateDto, 
  StockTransferUpdateDto,
  StockFilters 
} from '@/app/(protected)/Inventory/stock/types/stock';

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

// Stock endpoints (read-only)
export const getStocks = async (filters?: StockFilters): Promise<PaginatedResponse<Stock>> => {
  let url = 'inventory/stock/';
  
  if (filters) {
    // Remove undefined or empty values
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });
    
    const queryString = params.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }
  
  const response = await apiFetch(url);
  return response.json();
};

export const getStockById = async (id: number): Promise<Stock> => {
  const response = await apiFetch(`inventory/stock/${id}/`);
  return response.json();
};

// Note: These endpoints might be disabled (405 Method Not Allowed)
// Keep them for now but handle potential errors gracefully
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

// Stock Transfer endpoints (remain the same)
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