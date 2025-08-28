// app/transactions/payment-transaction/[id]/page.tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { notFound } from "next/navigation";
import { getTransaction } from "../actions/payment-transaction-actions";
import { SourceObjectDisplay } from "../types/payment-transaction-types";
import { formatCurrency, formatDate } from '@/lib/utils/utils';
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

  // Render based on the type
  switch (type) {
    case 'purchasepayment':
      return (
        <div className="text-sm space-y-1">
          <p><strong>Amount:</strong> {formatCurrency(source.amount)}</p>
          <p><strong>Payment Date:</strong> {formatDate(source.payment_date)}</p>
          <p><strong>For Purchase Order:</strong> <span className="font-mono">{source.purchase_order}</span></p>
        </div>
      );
    case 'invoicepayment':
      return (
        <div className="text-sm space-y-1">
          <p><strong>Amount:</strong> {formatCurrency(source.amount)}</p>
          <p><strong>Payment Date:</strong> {formatDate(source.payment_date)}</p>
          <p><strong>For Invoice:</strong> <span className="font-mono">{source.invoice}</span></p>
        </div>
      );
    case 'pettycashexpense':
       return (
        <div className="text-sm space-y-1">
          <p><strong>Expense:</strong> {source.name}</p>
          <p><strong>Amount:</strong> {formatCurrency(source.amount)}</p>
          <p><strong>Date:</strong> {formatDate(source.date)}</p>
        </div>
      );
    default:
      return <p className="text-sm text-muted-foreground">Unknown source object type: {type}</p>;
  }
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
            <p className="text-muted-foreground">on {formatDate(tx.date, true)}</p>
          </div>
        </header>

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle>Payment Details</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
                <p><strong>Payment Type ID:</strong> {tx.payment_type}</p>
                {tx.bank_account && <p><strong>Bank Account ID:</strong> {tx.bank_account}</p>}
                {tx.mfs_account && <p><strong>MFS Account ID:</strong> {tx.mfs_account}</p>}
                {tx.cash_account && <p><strong>Cash Account ID:</strong> {tx.cash_account}</p>}
                {tx.petty_cash_account && <p><strong>Petty Cash ID:</strong> {tx.petty_cash_account}</p>}
                {tx.cheque_number && <p><strong>Cheque No:</strong> {tx.cheque_number} ({tx.cheque_status})</p>}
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
                    <p><strong>Transaction ID:</strong> {tx.id}</p>
                    <p><strong>Branch ID:</strong> {tx.branch}</p>
                    {tx.supplier && <p><strong>Supplier ID:</strong> {tx.supplier}</p>}
                    <p><strong>Notes:</strong> {tx.notes || 'N/A'}</p>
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