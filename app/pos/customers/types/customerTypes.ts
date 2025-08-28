
// Represents the full Customer object received from the API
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
  customer_balance: string; // DecimalFields are strings in JSON
  total_purchased: string;
  total_paid: string;
  total_due: string;
  customer_created_at: string; // DateTimeFields are strings (ISO 8601)
  customer_updated_at: string;
  is_active: boolean;
  created_by: number | null;
  created_by_email: string;
}

// The payload for creating a new customer.
// It's a subset of the full Customer type, only including writable fields.
export type CreateCustomerPayload = Omit<Customer, 
  'id' | 'customer_balance' | 'total_purchased' | 'total_paid' | 'total_due' | 
  'customer_created_at' | 'customer_updated_at' | 'created_by' | 'created_by_email'
>;

// The payload for updating a customer. It's often partial.
export type UpdateCustomerPayload = Partial<CreateCustomerPayload>;

export interface Transaction {
  id: number;
  type: 'sale' | 'payment' | 'refund';
  amount: string;
  description: string;
  created_at: string;
  balance_after: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

