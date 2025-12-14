// app/(protected)/Sale/CustomerFollowUp/actions/followupActions.ts

'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { API_BASE_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';

// Import types and schemas
import {
  CustomerFollowUp as CustomerFollowUpType,
  PaginatedCustomerFollowUp,
  CreateCustomerFollowUpPayload,
  UpdateCustomerFollowUpPayload,
  RescheduleFollowUpPayload,
  PaginatedResponse as PaginatedResponseType,
  CustomerFollowUpSchema,
  PaginatedCustomerFollowUpSchema,
  CreateCustomerFollowUpSchema,
  UpdateCustomerFollowUpSchema,
  RescheduleFollowUpSchema,
} from '../types/types';

// Define the API endpoint
const CUSTOMER_FOLLOWUPS_ENDPOINT = 'pos/customer-followups/';

// --- API Helper Functions ---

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
  
  const url = `${API_BASE_URL}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });

  if (!response.ok) {
    return handleApiError(response);
  }
  
  if (response.status === 204) {
    return response; // No content for successful delete
  }
  
  return response;
}

async function fetchPaginatedData<T>(endpoint: string, params?: URLSearchParams): Promise<PaginatedResponseType<T>> {
  const url = params ? `${endpoint}?${params.toString()}` : endpoint;
  const response = await apiFetch(url);
  return response.json();
}

async function fetchItemById<T>(endpoint: string, id: number): Promise<T> {
  // Ensure endpoint ends with slash
  const formattedEndpoint = endpoint.endsWith('/') ? endpoint : `${endpoint}/`;
  const response = await apiFetch(`${formattedEndpoint}${id}/`);
  return response.json();
}

// --- Customer Follow-Up Specific API Calls ---

export const getCustomerFollowUps = async (
  queryParams?: { [key: string]: string | number }
): Promise<PaginatedResponseType<CustomerFollowUpType>> => {
  const params = new URLSearchParams();
  if (queryParams) {
    Object.entries(queryParams).forEach(([key, value]) => {
      params.append(key, String(value));
    });
  }
  
  const data = await fetchPaginatedData<CustomerFollowUpType>(CUSTOMER_FOLLOWUPS_ENDPOINT, params);
  return PaginatedCustomerFollowUpSchema.parse(data);
};

export const getCustomerFollowUpById = async (id: number): Promise<CustomerFollowUpType> => {
  const data = await fetchItemById<CustomerFollowUpType>(CUSTOMER_FOLLOWUPS_ENDPOINT, id);
  return CustomerFollowUpSchema.parse(data);
};

export const createCustomerFollowUp = async (
  payload: CreateCustomerFollowUpPayload
): Promise<CustomerFollowUpType> => {
  const validatedData = CreateCustomerFollowUpSchema.parse(payload);
  const response = await apiFetch(CUSTOMER_FOLLOWUPS_ENDPOINT, {
    method: 'POST',
    body: JSON.stringify(validatedData),
  });
  
  revalidatePath('/Sale/CustomerFollowUp');
  const data = await response.json();
  return CustomerFollowUpSchema.parse(data);
};

export const updateCustomerFollowUp = async (
  id: number, 
  payload: UpdateCustomerFollowUpPayload
): Promise<CustomerFollowUpType> => {
  const validatedData = UpdateCustomerFollowUpSchema.parse(payload);
  const response = await apiFetch(`${CUSTOMER_FOLLOWUPS_ENDPOINT}${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(validatedData),
  });
  
  revalidatePath('/Sale/CustomerFollowUp');
  revalidatePath(`/Sale/CustomerFollowUp/${id}`);
  const data = await response.json();
  return CustomerFollowUpSchema.parse(data);
};

export const deleteCustomerFollowUp = async (id: number): Promise<void> => {
  await apiFetch(`${CUSTOMER_FOLLOWUPS_ENDPOINT}${id}/`, {
    method: 'DELETE',
  });
  
  revalidatePath('/Sale/CustomerFollowUp');
};

export const markFollowUpCompleted = async (id: number): Promise<{status: string}> => {
  const response = await apiFetch(`${CUSTOMER_FOLLOWUPS_ENDPOINT}${id}/mark-completed/`, {
    method: 'POST',
  });
  
  revalidatePath('/Sale/CustomerFollowUp');
  revalidatePath(`/Sale/CustomerFollowUp/${id}`);
  return response.json();
};

export const rescheduleFollowUp = async (
  id: number, 
  payload: RescheduleFollowUpPayload
): Promise<{status: string}> => {
  const validatedData = RescheduleFollowUpSchema.parse(payload);
  const response = await apiFetch(`${CUSTOMER_FOLLOWUPS_ENDPOINT}${id}/reschedule/`, {
    method: 'POST',
    body: JSON.stringify(validatedData),
  });
  
  revalidatePath('/Sale/CustomerFollowUp');
  revalidatePath(`/Sale/CustomerFollowUp/${id}`);
  return response.json();
};

// Re-export types for convenience
export type CustomerFollowUp = CustomerFollowUpType;
export type PaginatedResponse<T> = PaginatedResponseType<T>;