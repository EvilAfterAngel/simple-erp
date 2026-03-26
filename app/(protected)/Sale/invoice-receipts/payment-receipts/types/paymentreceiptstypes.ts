//app\(protected)\Sale\invoice-receipts\payment-receipts\types\paymentreceiptstypes.ts

// Import necessary types from other modules
import { MinimalCustomer, MinimalBranch } from "@/app/(protected)/Sale/invoice/types/invoiceType";
import { Product } from "@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType";
import { Organization } from "@/app/(protected)/Settings/organization/types/organization";
import { MinimalUser } from "@/app/(protected)/Settings/users/types/UserTypes";
import { MinimalReturn } from "../../../SOCL/types/types";


// --- Account Details Types ---
export interface BankDetails {
    id: number;
    name: string;
}

export interface AccountDetails {
    type: string;
    details: {
        id: number;
        bank_details?: BankDetails;
        account_name: string;
        account_number: string;
        balance: string;
        is_default_clearing_account: boolean;
        bank?: number;
    };
}

// --- Payment Receipt Types ---
export interface PaymentReceipt {
    invoice: any;
    id: number;
    receipt_number: string;
    invoice_number: string;
    invoice_id: number;
    customer: MinimalCustomer | string;
    branch: MinimalBranch | string;
    amount: string;
    payment_type_name: string;
    account_details: AccountDetails;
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


export interface PaymentReceiptPrintData {
    receipt: PaymentReceipt;
    organization: Organization;
    invoice: Invoice;
}


export type PaymentReceiptListQueryParams = {
    page?: number;
    page_size?: number;
    search?: string;
    ordering?: 'issued_at' | '-issued_at' | 'amount' | '-amount';
};

export interface InvoiceItem {
  id: number;
  product: Product;
  quantity: number;
  returned_quantity: number;
  unit_cost: string;
  total_price: string;
  payment_status: string;
  challan_item_status: string;
  can_be_returned: boolean;
  returnable_quantity: number;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  invoice_date: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  customer: MinimalCustomer;
  branch: MinimalBranch;
  created_by: MinimalUser;
  created_at: string;
  
  total_amount: string;
  original_total_amount: string;
  returned_amount: string;
  adjusted_total_amount: string;
  paid_amount: string;
  due_amount: string;
  
  items: InvoiceItem[];
  returns: MinimalReturn[];
}