// app/Accounts/payment-transaction/[id]/page.tsx

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { notFound } from "next/navigation";
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Receipt, ExternalLink } from "lucide-react";

// Layout & Auth
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";
import BreadCrumb from "@/components/BreadCrumb";
import { fetchCurrentUser } from "../../actions/DashboardActions";

// Utils & Actions
import { getTransaction } from "../actions/payment-transaction-actions";
import { SourceObjectDisplay } from "../types/payment-transaction-types";
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';

/**
 * SOURCE OBJECT VIEWER
 * Handles links to other modules based on the transaction source
 */
const SourceObjectViewer = ({ source, type }: { source: SourceObjectDisplay | null, type: string | null }) => {
  if (!source || !type) {
    return <p className="text-sm text-muted-foreground italic">Manual entry (No source document)</p>;
  }

  const linkStyle = "flex items-center gap-1.5 font-bold text-primary hover:underline";

  // FIX: Check if source is an object before using 'in' operator to solve Error 2322
  const isObject = typeof source === 'object' && source !== null;

  if (type === 'purchasepayment' && isObject && 'purchase_order' in source) {
    return (
      <div className="text-sm space-y-2">
        <div className="p-3 bg-muted/50 rounded-lg border border-dashed">
            <p className="text-xs text-muted-foreground uppercase mb-1">Source Document</p>
            <Link href={`/inventory/purchaseorder/${source.purchase_order}`} className={linkStyle}>
                PO #{source.purchase_order} <ExternalLink className="h-3 w-3" />
            </Link>
        </div>
        <p><strong>Payment Date:</strong> {formatDateTime(source.payment_date)}</p>
      </div>
    );
  }

  if (type === 'invoicepayment' && isObject && 'invoice' in source) {
    return (
      <div className="text-sm space-y-2">
         <div className="p-3 bg-muted/50 rounded-lg border border-dashed">
            <p className="text-xs text-muted-foreground uppercase mb-1">Source Document</p>
            <Link href={`/pos/invoice/${source.invoice}`} className={linkStyle}>
                Invoice #{source.invoice} <ExternalLink className="h-3 w-3" />
            </Link>
        </div>
        <p><strong>Payment Date:</strong> {formatDateTime(source.payment_date)}</p>
      </div>
    );
  }
  
  if (type === 'pettycashexpense' && isObject && 'name' in source) {
     return (
      <div className="text-sm space-y-2">
        <p className="font-semibold text-base">{source.name}</p>
        <p><strong>Date:</strong> {formatDateTime(source.date)}</p>
      </div>
    );
  }
  
  return <p className="text-sm text-muted-foreground">Type: {type}</p>;
};

export default async function TransactionDetailPage({ params }: { params: { id: string } }) {
  const transactionId = Number(params.id);
  if (isNaN(transactionId)) return notFound();

  try {
    const [tx, currentUser] = await Promise.all([
      getTransaction(transactionId),
      fetchCurrentUser()
    ]);

    // --- ACCESS CONTROL ---
    const isSuperuser = currentUser?.is_superuser ?? false;
    const allowedRoutes = currentUser?.allowedRoutes ?? [];
    const hasAccess = isSuperuser || allowedRoutes.some((pattern: string) => {
      const regex = new RegExp('^' + pattern.replace(/\[.*?\]/g, '[^/]+') + '$');
      return regex.test('/Accounts/payment-transaction');
    });

    if (!hasAccess) return notFound();

    const isDebit = ['expense', 'refund', 'supplier_payment'].includes(tx.transaction_type);

    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <BreadCrumb />
          </header>

          <main className="flex-1 p-6 md:p-8">
            <div className="max-w-5xl mx-auto space-y-6">
              <Button asChild variant="ghost" size="sm" className="-ml-2">
                <Link href="/Accounts/payment-transaction">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Back to Transactions
                </Link>
              </Button>

              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-primary/5 p-6 rounded-2xl border border-primary/10">
                <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-full ${isDebit ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                        <Receipt className="h-6 w-6" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight capitalize">
                            {tx.transaction_type.replace('_', ' ')}
                        </h1>
                        <p className="text-muted-foreground">Reference ID: {tx.id}</p>
                    </div>
                </div>
                <div className="text-left md:text-right">
                    <p className={`text-4xl font-black ${isDebit ? 'text-red-600' : 'text-green-600'}`}>
                        {isDebit ? '-' : '+'} {formatCurrency(tx.amount)}
                    </p>
                    {/* FIX: Replaced 'true' with an options object to solve Error 2559 */}
                    <p className="text-sm font-medium opacity-70">on {formatDateTime(tx.date, { dateStyle: 'medium', timeStyle: 'short' })}</p>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                <Card className="md:col-span-2">
                  <CardHeader><CardTitle className="text-lg">Financial Information</CardTitle></CardHeader>
                  <CardContent className="grid grid-cols-2 gap-y-4 text-sm">
                      <div>
                        <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Method</p>
                        <p className="font-medium text-base">{tx.payment_type.name}</p>
                      </div>

                      {tx.bank_account && (
                        <div className="col-span-2 md:col-span-1">
                          <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Account Info</p>
                          <p className="font-medium">{tx.bank_account.account_name}</p>
                          <p className="text-xs text-muted-foreground">{tx.bank_account.bank_details.name}</p>
                        </div>
                      )}

                      {tx.mfs_account && (
                        <div>
                          <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Provider</p>
                          <p className="font-medium">{tx.mfs_account.provider_name}</p>
                          <p className="font-mono">{tx.mfs_account.account_number}</p>
                        </div>
                      )}

                      {tx.cash_account && (
                        <div>
                          <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Source Branch</p>
                          <p className="font-medium">{tx.cash_account.branch_name}</p>
                        </div>
                      )}

                      {tx.cheque_number && (
                        <div>
                          <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Cheque Status</p>
                          <p className="font-medium">{tx.cheque_number}</p>
                          <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-bold">{tx.cheque_status}</span>
                        </div>
                      )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-lg">Audit & Link</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <SourceObjectViewer source={tx.source_object_display} type={tx.content_type_model} />
                    <Separator />
                    <div className="text-sm">
                         <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Transaction Recorded Branch</p>
                         <p className="font-medium">{tx.branch.name}</p>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="md:col-span-3">
                    <CardHeader><CardTitle className="text-lg">Internal Notes</CardTitle></CardHeader>
                    <CardContent>
                        {tx.supplier && (
                             <div className="mb-4 p-4 border rounded-lg bg-muted/20">
                                <p className="text-xs text-muted-foreground uppercase font-bold mb-1">Associated Supplier</p>
                                <p className="font-semibold">{tx.supplier.supplier_name}</p>
                             </div>
                        )}
                        <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground italic">
                            {tx.notes || "No additional notes provided for this transaction."}
                        </p>
                    </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </SidebarInset>
      </SidebarProvider>
    );
  } catch (error) {
    console.error("Failed to fetch transaction details:", error);
    return notFound();
  }
}