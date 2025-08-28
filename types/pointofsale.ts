// C:\Users\ivo_i\Desktop\Frontend\frontend\types\pos-types\pointofsale.ts
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

// --- POINT OF SALE ---

export interface Shop {
    id: number;
    // FIX: created_by will be the ID if it's a default ForeignKey, not the full object. 
    // If your serializer nests it, then `CustomUser | null` is correct. Assuming default here.
    created_by: number | null; 
    created_by_email: string | null;
    shop_name: string;
    shop_address: string;
    phone_number: string;
    image: string | null;
    warehouse: string;
    is_active: boolean;
    shop_created_at: string;
    shop_updated_at: string;
}

export interface PettyCashExpense {
    id: number;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    name: string;
    shop: string;
    notes: string | null;
    date: string;
    amount: number;
    shop_petty_cash_balance: number | null;
    pettycash_created_at: string;
    pettycash_updated_at: string;
}

export interface Customer {
    id: number;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    title: 'Mr' | 'Sir' | 'Miss' | 'Mrs' | null;
    customer_name: string;
    phone_number1: string;
    phone_number2: string | null;
    address: string;
    post_code: string | null;
    city: string | null;
    house_or_flat_no: string | null;
    customer_balance: number;
    total_purchased: number;
    total_paid: number;
    total_due: number;
    customer_created_at: string;
    customer_updated_at: string;
    is_active: boolean;
}

export interface CustomerPaymentDetail {
    id: number;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    customer: number; // FIX: Default FK serialization is ID
    invoice: number;
    amount_paid: number;
    amount_due: number;
    transaction_type: 'purchased' | 'exchanged' | 'returned' | 'payment';
    return_amount: number | null;
    return_reason: string;
    payment_date: string;
}

export interface Invoice {
    id: number;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    invoice_number: string;
    customer: number; // FIX: Default FK serialization is ID
    shop: number; // FIX: Default FK serialization is ID
    invoice_date: string;
    created_at: string;
    updated_at: string;
    status: 'pending' | 'processing' | 'completed';
}

export interface InvoiceItem {
    id: number;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    invoice: number; // FIX: Default FK serialization is ID
    product: number; // FIX: Default FK serialization is ID
    quantity: number;
    unit_cost: number;
    total_price: number;
    due_amount: number;
    discount: number;
    tax: number;
    vat: number;
    subtotal: number;
    payment_type: string;
    payment_status: string;
    status: 'in_progress' | 'completed';
    fulfillment_status: 'FROM_STOCK' | 'PENDING_TRANSFER' | 'PENDING_BACKORDER';
}

export interface Challan {
    id: number;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    invoice: number;
    shop: number; // FIX: Default FK serialization is ID
    status: 'in_progress' | 'delivered' | 'booking' | 'returned' | 'exchanged';
    delivery_date: string | null;
    created_at: string;
    updated_at: string;
}

export interface ChallanItem {
    id: number;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    challan: number; // FIX: Default FK serialization is ID
    invoice_item: number; // FIX: Default FK serialization is ID
    quantity: number;
    status: 'in_progress' | 'completed';
}

export interface Quotation {
    id: number;
    date_issued: string;
    valid_until: string;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    customer: number; // FIX: Default FK serialization is ID
    total_amount: number;
    status: 'Pending' | 'Approved' | 'Rejected';
    quotation_number: string;
    created_at: string;
    updated_at: string;
}

export interface QuotationItem {
    id: number;
    quotation: number; // FIX: Default FK serialization is ID
    product: number | null; // FIX: Default FK serialization is ID
    quantity: number;
    unit_cost: number;
    total_price: number;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    created_at: string;
    updated_at: string;
}

export interface Return {
    id: number;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    invoice_item: number; // FIX: This is a OneToOneField, which serializes to an ID by default.
    return_reason: string;
    return_date: string;
    processed: boolean;
}

export interface Exchange {
    id: number;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    returned_item_return: number; // FIX: OneToOneField -> ID
    new_purchased_item: number; // FIX: OneToOneField -> ID
    exchanged: boolean;
}

export interface InvoicePayment {
    id: number;
    created_by: number | null; // FIX: Default FK serialization is ID
    created_by_email: string | null;
    invoice: number; // FIX: Default FK serialization is ID
    payment_method: 'Cash' | 'Credit Card' | 'Debit Card' | 'Bank Transfer' | 'Cheque' | 'Other';
    amount: number;
    payment_date: string;
}