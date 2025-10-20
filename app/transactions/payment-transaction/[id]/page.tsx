// app/transactions/payment-transaction/[id]/page.tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { notFound } from "next/navigation";
import { getTransaction } from "../actions/payment-transaction-actions";
import { SourceObjectDisplay } from "../types/payment-transaction-types";
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from "lucide-react";

// A helper component to render the Source Object details
const SourceObjectViewer = ({ source, type }: { source: SourceObjectDisplay | null, type: string | null }) => {
  if (!source || !type) {
    return <p className="text-sm text-muted-foreground">This was a manually created transaction.</p>;
  }

  // Check if source is a simple string (fallback)
  if (typeof source === 'string') {
    return <p>{source}</p>;
  }

  // --- FIX: Use "in" operator as a type guard ---
  // This helps TypeScript understand which shape the object has.
  if (type === 'purchasepayment' && 'purchase_order' in source) {
    return (
      <div className="text-sm space-y-1">
        <p><strong>Amount:</strong> {formatCurrency(source.amount)}</p>
        <p><strong>Payment Date:</strong> {formatDateTime(source.payment_date)}</p>
        <p><strong>For Purchase Order:</strong> <Link href={`/inventory/purchaseorder/${source.purchase_order}`} className="font-mono text-blue-600 hover:underline">{source.purchase_order}</Link></p>
      </div>
    );
  }

  if (type === 'invoicepayment' && 'invoice' in source) {
    return (
      <div className="text-sm space-y-1">
        <p><strong>Amount:</strong> {formatCurrency(source.amount)}</p>
        <p><strong>Payment Date:</strong> {formatDateTime(source.payment_date)}</p>
        <p><strong>For Invoice:</strong> <Link href={`/pos/invoice/${source.invoice}`} className="font-mono text-blue-600 hover:underline">{source.invoice}</Link></p>
      </div>
    );
  }
  
  if (type === 'pettycashexpense' && 'name' in source) {
     return (
      <div className="text-sm space-y-1">
        <p><strong>Expense:</strong> {source.name}</p>
        <p><strong>Amount:</strong> {formatCurrency(source.amount)}</p>
        <p><strong>Date:</strong> {formatDateTime(source.date)}</p>
      </div>
    );
  }
  
  return <p className="text-sm text-muted-foreground">Unknown or malformed source object type: {type}</p>;
};

export default async function TransactionDetailPage({ params }: { params: { id: string } }) {
  const transactionId = Number(params.id);
  if (isNaN(transactionId)) return notFound();

  try {
    const tx = await getTransaction(transactionId);

    const isDebit = ['expense', 'refund', 'supplier_payment'].includes(tx.transaction_type);

    return (
      <div className="p-4 md:p-8 max-w-4xl mx-auto">
        <Button asChild variant="outline" size="sm" className="mb-4">
          <Link href="/transactions/payment-transaction">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to All Transactions
          </Link>
        </Button>

        <header className="mb-6 border-b pb-4">
          <h1 className="text-4xl font-bold tracking-tight capitalize">
            {tx.transaction_type.replace('_', ' ')}
          </h1>
          <div className="flex items-baseline gap-2 mt-2">
             <p className={`text-3xl font-semibold ${isDebit ? 'text-red-600' : 'text-green-600'}`}>
                {isDebit ? '-' : '+'}
                {formatCurrency(tx.amount)}
            </p>
            <p className="text-muted-foreground">on {formatDateTime(tx.date, true)}</p>
          </div>
        </header>

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle>Payment Details</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
                {/* --- START OF FIX 1 --- */}
                <p><strong>Payment Type:</strong> {tx.payment_type.name}</p>
                {tx.bank_account && <p><strong>Bank Account:</strong> {tx.bank_account.account_name} ({tx.bank_account.bank_details.name})</p>}
                {tx.mfs_account && <p><strong>MFS Account:</strong> {tx.mfs_account.provider_name} ({tx.mfs_account.account_number})</p>}
                {tx.cash_account && <p><strong>Cash Account:</strong> {tx.cash_account.branch_name}</p>}
                {tx.petty_cash_account && <p><strong>Petty Cash:</strong> {tx.petty_cash_account.branch_name}</p>}
                {tx.cheque_number && <p><strong>Cheque No:</strong> {tx.cheque_number} ({tx.cheque_status})</p>}
                {/* --- END OF FIX 1 --- */}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Source Document</CardTitle></CardHeader>
            <CardContent>
              <SourceObjectViewer source={tx.source_object_display} type={tx.content_type_model} />
            </CardContent>
          </Card>
          
          <div className="md:col-span-2">
            <Card>
                <CardHeader><CardTitle>Additional Info</CardTitle></CardHeader>
                <CardContent className="space-y-3 text-sm">
                    {/* --- START OF FIX 2 --- */}
                    <p><strong>Transaction ID:</strong> {tx.id}</p>
                    <p><strong>Branch:</strong> {tx.branch.name}</p>
                    {tx.supplier && <p><strong>Supplier:</strong> {tx.supplier.supplier_name}</p>}
                    <p><strong>Notes:</strong> {tx.notes || 'N/A'}</p>
                    {/* --- END OF FIX 2 --- */}
                </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  } catch (error) {
    console.error("Failed to fetch transaction details:", error);
    return notFound();
  }
}