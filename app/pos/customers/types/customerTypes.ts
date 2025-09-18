export interface Customer {
  id: number;
  title: string | null;
  customer_name: string;
  phone_number1: string;
  phone_number2: string | null;
  address: string;
  post_code: string | null;
  city: string | null;
  house_or_flat_no: string | null;
  customer_balance: string;
  total_purchased: string;
  total_paid: string;
  total_due: string;
  customer_created_at: string;
  customer_updated_at: string;
  is_active: boolean;
  created_by_email: string | null;
}

export interface Transaction {
  id: number;
  invoice: number;
  customer: number;
  transaction_type: 'purchased' | 'exchanged' | 'returned' | 'payment';
  amount_paid: string;
  amount_due: string;
  return_amount: string | null;
  return_reason: string | null;
  payment_date: string;
}


export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type CreateCustomerPayload = Omit<Customer, 'id' | 'customer_balance' | 'total_purchased' | 'total_paid' | 'total_due' | 'customer_created_at' | 'customer_updated_at' | 'created_by_email'>;
export type UpdateCustomerPayload = Partial<CreateCustomerPayload>;