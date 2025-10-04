//app\pos\payment-receipts\types\paymentreceiptstypes.ts

// Import necessary types from other modules
import { MinimalCustomer, MinimalBranch, MinimalUser, Invoice } from "@/app/pos/invoice/types/invoiceType";
import { Organization } from "@/app/Settings/organization/types/organization";


// --- Payment Receipt Types ---

export interface PaymentReceipt {
    id: number;
    receipt_number: string;
    invoice_number: string;
    invoice_id: number;
    customer: MinimalCustomer | string;
    branch: MinimalBranch | string;
    amount: string;
    payment_type_name: string;
    issued_by: MinimalUser | string | null;
    issued_at: string;
    notes: string | null;
}

export interface PaymentReceiptListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: PaymentReceipt[];
}

// --- Refund Receipt Types ---

export interface RefundReceipt {
    id: number;
    receipt_number: string;
    invoice_number: string;
    customer: MinimalCustomer | string;
    branch: MinimalBranch | string;
    amount: string;
    payment_type_name: string;
    issued_by: MinimalUser | string | null;
    issued_at: string;
    notes: string | null;
}
export interface PaymentReceiptPrintData {
    receipt: PaymentReceipt;
    organization: Organization;
    invoice: Invoice;
}

export interface RefundReceiptListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: RefundReceipt[];
}

export type PaymentReceiptListQueryParams = {
    page?: number;
    page_size?: number;
    search?: string;
    ordering?: 'issued_at' | '-issued_at' | 'amount' | '-amount';
};
