//app\(protected)\Sale\refund-receipts\refund-receipts\types\refundreceiptstypes.ts
import { MinimalCustomer, MinimalBranch } from "@/app/(protected)/Sale/invoice/types/invoiceType";
import { Product } from "@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType";
import { MinimalUser } from "@/app/(protected)/Settings/users/types/UserTypes";
import { MinimalReturn } from "../../../SOCL/types/types";

// --- Refund Receipt Types ---
export interface RefundReceipt {
    invoice_id: any;
    id: number;
    receipt_number: string;
    invoice_number: string;
    customer: string;
    branch: string;
    amount: string;
    payment_type_name: string;
    refund_method: string;
    issued_by: string;
    issued_at: string;
    notes: string;
}

export interface RefundReceiptListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: RefundReceipt[];
}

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