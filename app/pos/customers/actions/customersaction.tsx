// /app/pos/customers/actions/customersaction.ts

'use server';

import { z } from 'zod';
import * as T from '../types/customerTypes';
import * as T_Invoice from '../../invoice/types/invoiceType';
import {
  fetchPaginatedData,
  fetchAllPaginatedData,
  fetchItemById,
  createItem,
  updateItem,
  deleteItem,
} from '@/lib/utils/apiutils';
import { PaginatedResponse } from '@/lib/utils/apiutils';

const CUSTOMERS_ENDPOINT = 'pos/customers/';
const CUSTOMER_TRANSACTIONS_ENDPOINT = 'pos/customer-payment-details/';
const CUSTOMER_REVALIDATION_PATHS = ['/dashboard/customers']; 

const customerPayloadSchema = z.object({
  title: z.string().nullable().optional(),
  customer_name: z.string().min(1, 'Customer name is required'),
  phone_number1: z.string().min(1, 'Primary phone number is required'),
  phone_number2: z.string().nullable().optional(),
  address: z.string().min(1, 'Address is required'),
  post_code: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  house_or_flat_no: z.string().nullable().optional(),
  is_active: z.boolean().optional(),
});

const customerTransactionSchema = z.object({
    id: z.number(),
    invoice: z.number(),
    customer: z.number(),
    transaction_type: z.enum(['purchased', 'exchanged', 'returned', 'payment']),
    amount_paid: z.string(),
    amount_due: z.string(),
    return_amount: z.string().nullable(),
    return_reason: z.string().nullable(),
    payment_date: z.string().datetime(),
});


export const getCustomers = async (params?: URLSearchParams): Promise<PaginatedResponse<T.Customer>> => {
  return await fetchPaginatedData<T.Customer>(CUSTOMERS_ENDPOINT, params);
};

export const getAllCustomers = async (): Promise<T.Customer[]> => {
  return await fetchAllPaginatedData<T.Customer>(CUSTOMERS_ENDPOINT);
};

export const getCustomer = async (id: number): Promise<T.Customer> => {
  return await fetchItemById<T.Customer>(CUSTOMERS_ENDPOINT, id);
};


export const createCustomer = async (data: T.CreateCustomerPayload): Promise<T.Customer> => {
  return await createItem(CUSTOMERS_ENDPOINT, data, customerPayloadSchema, CUSTOMER_REVALIDATION_PATHS);
};

export const updateCustomer = async (id: number, data: T.UpdateCustomerPayload): Promise<T.Customer> => {
  return await updateItem(CUSTOMERS_ENDPOINT, id, data, customerPayloadSchema.partial(), CUSTOMER_REVALIDATION_PATHS);
};

export const deleteCustomer = async (id: number): Promise<void> => {
  return await deleteItem(CUSTOMERS_ENDPOINT, id, CUSTOMER_REVALIDATION_PATHS);
};

export const getCustomerTransactions = async (
    customerId: number,
    params?: URLSearchParams
): Promise<PaginatedResponse<z.infer<typeof customerTransactionSchema>>> => {
    if (!customerId) {
        throw new Error('Customer ID is required to fetch transactions.');
    }

    const queryParams = new URLSearchParams(params);
    queryParams.set('customer', customerId.toString());

    return await fetchPaginatedData<z.infer<typeof customerTransactionSchema>>(
        CUSTOMER_TRANSACTIONS_ENDPOINT,
        queryParams
    );
};