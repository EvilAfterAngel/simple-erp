//app\(protected)\Sale\refund-receipts\refund-receipts\types\refundreceiptstypes.ts


// --- Refund Receipt Types ---
export interface RefundReceipt {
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
