//app\pos\payment-receipts\types\paymentreceiptstypes.ts

// Import necessary types from other modules
import { MinimalCustomer, MinimalBranch, MinimalUser } from "@/app/pos/invoice/types/invoiceType";
import { Organization } from "@/app/settings/types/SettingsTypes";

// --- Payment Receipt Types ---

export interface PaymentReceipt {
    id: number;
    receipt_number: string;
    invoice_number: string;
    customer: MinimalCustomer | string; // Can be the customer object or customer name (StringRelatedField)
    branch: MinimalBranch | string;     // Can be the branch object or branch name (StringRelatedField)
    amount: string; // Representing DecimalField as string
    payment_type_name: string;
    issued_by: MinimalUser | string | null; // Can be the user object, user name, or null (StringRelatedField)
    issued_at: string; // ISO 8601 timestamp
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
    customer: MinimalCustomer | string; // Can be the customer object or customer name (StringRelatedField)
    branch: MinimalBranch | string;     // Can be the branch object or branch name (StringRelatedField)
    amount: string; // Representing DecimalField as string
    payment_type_name: string;
    issued_by: MinimalUser | string | null;  // Can be the user object, user name, or null (StringRelatedField)
    issued_at: string; // ISO 8601 timestamp
    notes: string | null;
}
export interface PaymentReceiptPrintData {
    receipt: PaymentReceipt;
    organization: Organization;
}

export interface RefundReceiptListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: RefundReceipt[];
}
