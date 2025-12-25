'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Search, MoreHorizontal, FileText, RefreshCw, CheckCircle, XCircle, PlusCircle, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import {
  getExchanges,
  approveExchange,
  rejectExchange,
  processExchange,
  getPaymentTypes,
  getBankAccounts,
  getMFSAccounts,
  getCashAccounts,
} from './actions/actions';
import {
  Exchange,
  ExchangeListResponse,
  ExchangeStatus,
  ProcessExchangePayload,
  PaymentType,
  BankAccount,
  MFSAccount,
  CashAccount,
} from './types/types';
import { formatCurrency, formatDate } from '@/lib/utils/utils';
import { useAuth } from "@/context/AuthContext"; // --- PERMISSIONS: IMPORT HOOK ---

// Configuration for status badges
const STATUS_CONFIG: Record<ExchangeStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  pending_approval: { label: 'Pending Approval', variant: 'secondary' },
  approved: { label: 'Approved', variant: 'outline' },
  rejected: { label: 'Rejected', variant: 'destructive' },
  processed: { label: 'Processed', variant: 'default' },
};

type TabType = 'all' | 'pending_approval' | 'approved' | 'processed';

export default function ExchangeListPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabType) || 'all';

  // --- PERMISSIONS LOGIC UPDATED to use useAuth().can() ---
  const { can, loading: authLoading } = useAuth();
  
  // Based on the logic in AuthContext.tsx:
  const canCreate = useMemo(() => can('add'), [can]);
  const canApproveRejectProcess = useMemo(() => can('change'), [can]);
  const canViewDetails = useMemo(() => can('view'), [can]);
  // --- END OF PERMISSIONS LOGIC ---

  // Component State
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedExchange, setSelectedExchange] = useState<Exchange | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // Dialog & Form State
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [processDialogOpen, setProcessDialogOpen] = useState(false);
  const [processPayload, setProcessPayload] = useState<ProcessExchangePayload>({});

  // Data for Refund Form
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [mfsAccounts, setMfsAccounts] = useState<MFSAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);

  // Fetch exchanges based on current filters
  const fetchExchanges = async () => {
    // Prevent fetching while auth context is still loading to ensure permissions are resolved
    if (authLoading) return; 
    try {
      setLoading(true);
      setError(null);
      // Assuming getExchanges supports filtering by activeTab directly if it maps to status filters
      const response: ExchangeListResponse = await getExchanges(page, pageSize, searchTerm, activeTab);
      setExchanges(response.results);
      setTotalCount(response.count);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch exchanges';
      setError(errorMessage);
      toast.error("Failed to load exchanges", { description: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  // Effects
  useEffect(() => {
    fetchExchanges();
  }, [activeTab, page, searchTerm, authLoading]);

  useEffect(() => {
    const loadFormData = async () => {
      try {
        const [pTypes, bAccounts, mAccounts, cAccounts] = await Promise.all([
          getPaymentTypes(), getBankAccounts(), getMFSAccounts(), getCashAccounts(),
        ]);
        setPaymentTypes(pTypes);
        setBankAccounts(bAccounts);
        setMfsAccounts(mAccounts);
        setCashAccounts(cAccounts);
      } catch (err) {
        setError("Failed to load data for processing exchanges.");
        console.error("Error loading form data:", err);
      }
    };
    if (!authLoading) {
        loadFormData();
    }
  }, [authLoading]);

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    params.set('tab', activeTab);
    // Use router.replace to update URL without creating a new history entry unless necessary
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    if (window.location.search !== `?${params.toString()}`) {
        router.replace(newUrl);
    }
  }, [activeTab, searchParams, router]);

  // Action Handlers
  const handleApprove = async (exchangeId: number) => {
    if (!canApproveRejectProcess) {
        toast.error("Permission Denied", { description: "You are not authorized to approve exchanges." });
        return;
    }
    try {
      setActionLoading(exchangeId);
      await approveExchange(exchangeId);
      toast.success("Exchange approved successfully.");
      await fetchExchanges();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to approve exchange';
      setError(errorMessage);
      toast.error("Error", { description: errorMessage });
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (exchangeId: number) => {
    if (!canApproveRejectProcess) {
        toast.error("Permission Denied", { description: "You are not authorized to reject exchanges." });
        return;
    }
    if (!rejectionReason.trim()) {
      setError('Rejection reason is required');
      toast.error('Validation Error', { description: 'Rejection reason is required.' });
      return;
    }
    try {
      setActionLoading(exchangeId);
      await rejectExchange(exchangeId, { rejection_reason: rejectionReason });
      setRejectDialogOpen(false);
      setRejectionReason('');
      toast.success("Exchange rejected successfully.");
      await fetchExchanges();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reject exchange';
      setError(errorMessage);
      toast.error("Error", { description: errorMessage });
    } finally {
      setActionLoading(null);
    }
  };

  const handleProcess = async (exchangeId: number) => {
    if (!canApproveRejectProcess) {
        toast.error("Permission Denied", { description: "You are not authorized to process exchanges." });
        return;
    }
    try {
      setActionLoading(exchangeId);
      await processExchange(exchangeId, processPayload);
      setProcessDialogOpen(false);
      setProcessPayload({});
      toast.success("Exchange processed successfully!");
      await fetchExchanges();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to process exchange';
      setError(errorMessage);
      toast.error("Error", { description: errorMessage });
    } finally {
      setActionLoading(null);
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);
  const isCredit = selectedExchange && parseFloat(selectedExchange.price_difference) < 0;

  if (authLoading) {
    return <div className="flex justify-center items-center h-screen"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }
  
  if (!canViewDetails && !canCreate) {
     return (
        <div className="container mx-auto py-6 space-y-6">
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mt-6" role="alert">
                <p className="font-bold">Access Denied</p>
                <p className="block sm:inline">You do not have permission to view the Exchange Management page.</p>
            </div>
        </div>
    );
  }


  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Exchange Management</h1>
          <p className="text-muted-foreground">Approve, reject, and process product exchanges.</p>
        </div>
        <div className="flex gap-2">
          {/* PERMISSIONS: Conditionally render Create button */}
          {canCreate && (
            <Button onClick={() => router.push('/Sale/Exchange/create')} className="gap-2">
              <PlusCircle className="h-4 w-4" /> Create Exchange
            </Button>
          )}
          <Button onClick={fetchExchanges} variant="outline" className="gap-2" disabled={loading || authLoading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex space-x-1 flex-wrap">
              {(['all', 'pending_approval', 'approved', 'processed'] as TabType[]).map((tab) => (
                <Button key={tab} variant={activeTab === tab ? 'default' : 'ghost'} onClick={() => { setActiveTab(tab); setPage(1); }} className="capitalize">
                  {tab.replace(/_/g, ' ')}
                </Button>
              ))}
            </div>
            <div className="relative flex-1 sm:flex-none">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search exchanges..." className="pl-8" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {error && (<Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>)}
          {loading ? (<div className="flex justify-center items-center py-8"><Loader2 className="h-8 w-8 animate-spin" /></div>)
          : exchanges.length === 0 ? (<div className="text-center py-8 text-muted-foreground">No exchanges found.</div>)
          : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Exchange ID</TableHead>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Items Exchanged</TableHead>
                    <TableHead>Price Difference</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {exchanges.map((exchange) => (
                    <TableRow key={exchange.id}>
                      <TableCell className="font-medium">#{exchange.id}</TableCell>
                      <TableCell>
                        <p>{exchange.invoice.invoice_number}</p>
                        <p className="text-sm text-muted-foreground">{exchange.invoice.customer.customer_name}</p>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span>{exchange.returned_item.product.product_name} ({exchange.returned_quantity}x)</span>
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                          <span>{exchange.new_product.product_name} ({exchange.new_quantity}x)</span>
                        </div>
                      </TableCell>
                      <TableCell className={parseFloat(exchange.price_difference) < 0 ? 'text-green-600' : 'text-red-600'}>
                        {formatCurrency(exchange.price_difference)}
                      </TableCell>
                      <TableCell><Badge variant={STATUS_CONFIG[exchange.status].variant}>{STATUS_CONFIG[exchange.status].label}</Badge></TableCell>
                      <TableCell>{formatDate(exchange.created_at || '')}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            {canViewDetails && (
                              <DropdownMenuItem onClick={() => setSelectedExchange(exchange)}><FileText className="h-4 w-4 mr-2" /> View Details</DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            {/* PERMISSIONS: Conditionally render status-changing actions */}
                            {canApproveRejectProcess && exchange.status === 'pending_approval' && (
                              <>
                                <DropdownMenuItem onClick={() => handleApprove(exchange.id)} disabled={actionLoading === exchange.id}><CheckCircle className="h-4 w-4 mr-2" /> {actionLoading === exchange.id ? 'Approving...' : 'Approve'}</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => { setSelectedExchange(exchange); setRejectDialogOpen(true); }}><XCircle className="h-4 w-4 mr-2" /> Reject</DropdownMenuItem>
                              </>
                            )}
                            {canApproveRejectProcess && exchange.status === 'approved' && (
                              <DropdownMenuItem onClick={() => { setSelectedExchange(exchange); setProcessDialogOpen(true); }}><CheckCircle className="h-4 w-4 mr-2" /> Process Exchange</DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex items-center justify-end space-x-2 py-4">
                <Button variant="outline" size="sm" onClick={() => setPage(page - 1)} disabled={page <= 1}><ChevronLeft className="h-4 w-4 mr-1" /> Previous</Button>
                <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
                <Button variant="outline" size="sm" onClick={() => setPage(page + 1)} disabled={page >= totalPages}>Next <ChevronRight className="h-4 w-4 ml-1" /></Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Details Dialog */}
      <Dialog open={!!selectedExchange && !rejectDialogOpen && !processDialogOpen} onOpenChange={(isOpen) => !isOpen && setSelectedExchange(null)}>
        <DialogContent className="max-w-4xl"><DialogHeader><DialogTitle>Exchange Details for #{selectedExchange?.id}</DialogTitle></DialogHeader>
          {selectedExchange && (<div className="grid gap-6 py-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1"><h4 className="font-semibold text-muted-foreground">Invoice</h4><p>{selectedExchange.invoice.invoice_number}</p></div>
              <div className="md:col-span-1"><h4 className="font-semibold text-muted-foreground">Customer</h4><p>{selectedExchange.invoice.customer.customer_name}</p></div>
              <div className="md:col-span-1"><h4 className="font-semibold text-muted-foreground">Status</h4><p><Badge variant={STATUS_CONFIG[selectedExchange.status].variant}>{STATUS_CONFIG[selectedExchange.status].label}</Badge></p></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
              <div><h4 className="font-semibold">Item Returned</h4><p>{selectedExchange.returned_quantity}x {selectedExchange.returned_item.product.product_name}</p></div>
              <div><h4 className="font-semibold">New Item</h4><p>{selectedExchange.new_quantity}x {selectedExchange.new_product.product_name}</p></div>
            </div>
            <div className="border-t pt-4"><h4 className="font-semibold">Financial Summary</h4><p>Price Difference: <span className={parseFloat(selectedExchange.price_difference) < 0 ? 'text-green-600' : 'text-red-600'}>{formatCurrency(selectedExchange.price_difference)}</span></p></div>
            {selectedExchange.notes && (<div className="border-t pt-4"><h4 className="font-semibold">Notes</h4><p className="text-muted-foreground">{selectedExchange.notes}</p></div>)}
            {selectedExchange.status === 'rejected' && selectedExchange.rejection_reason && (<Alert variant="destructive"><AlertDescription><strong>Rejection Reason:</strong> {selectedExchange.rejection_reason}</AlertDescription></Alert>)}
          </div>)}
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent><DialogHeader><DialogTitle>Reject Exchange #{selectedExchange?.id}</DialogTitle><DialogDescription>Please provide a reason for rejecting this exchange request.</DialogDescription></DialogHeader>
          <div className="space-y-4 py-4">
            <Input placeholder="Enter rejection reason..." value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
              <Button variant="destructive" onClick={() => selectedExchange && handleReject(selectedExchange.id)} disabled={!rejectionReason.trim() || actionLoading === selectedExchange?.id}>
                {actionLoading === selectedExchange?.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Confirm Rejection
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Process Exchange Dialog */}
<Dialog open={processDialogOpen} onOpenChange={setProcessDialogOpen}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Process Exchange #{selectedExchange?.id}</DialogTitle>
    </DialogHeader>
    <div className="space-y-4 py-4">
      {isCredit ? (
        (() => {
          const selectedPaymentType = paymentTypes.find(
            (pt) => pt.id === processPayload.refund_payment_type_id
          );
          const selectedPaymentTypeName = selectedPaymentType?.name;

          // Assuming these payment names map to specific source account requirements
          const BANK_PAYMENT_TYPES = new Set([
            'Bank Transfer', 'Card', 'Cheque', 'Cheque Deposits'
          ]);

          const isProcessButtonDisabled =
            actionLoading === selectedExchange?.id ||
            !selectedPaymentTypeName ||
            (selectedPaymentTypeName === 'Cash' && !processPayload.refund_cash_account_id) ||
            (selectedPaymentTypeName === 'Mobile Payment' && !processPayload.refund_mfs_account_id) ||
            (BANK_PAYMENT_TYPES.has(selectedPaymentTypeName) && !processPayload.refund_bank_account_id);

          return (
            <>
              <Alert variant="default">
                <AlertDescription>
                  This exchange results in a credit of <strong>{formatCurrency(selectedExchange?.price_difference)}</strong> to the customer. Please provide refund details.
                </AlertDescription>
              </Alert>
              
              <Select
                value={processPayload.refund_payment_type_id ? String(processPayload.refund_payment_type_id) : ''}
                onValueChange={(value) => {
                  setProcessPayload({
                    refund_payment_type_id: Number(value),
                    refund_bank_account_id: null,
                    refund_mfs_account_id: null,
                    refund_cash_account_id: null,
                  });
                }}
              >
                <SelectTrigger><SelectValue placeholder="Select Payment Type" /></SelectTrigger>
                <SelectContent>
                  {paymentTypes.map((pt) => <SelectItem key={pt.id} value={String(pt.id)}>{pt.name}</SelectItem>)}
                </SelectContent>
              </Select>
              
              {selectedPaymentTypeName && BANK_PAYMENT_TYPES.has(selectedPaymentTypeName) && (
                <Select
                  value={String(processPayload.refund_bank_account_id || '')}
                  onValueChange={(value) => setProcessPayload(prev => ({ ...prev, refund_bank_account_id: value ? Number(value) : null }))}
                >
                  <SelectTrigger><SelectValue placeholder="Source: Bank Account" /></SelectTrigger>
                  <SelectContent>
                    {bankAccounts.map((acc) => <SelectItem key={acc.id} value={String(acc.id)}>{acc.account_name} - {acc.account_number}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}

              {selectedPaymentTypeName === 'Mobile Payment' && (
                <Select
                  value={String(processPayload.refund_mfs_account_id || '')}
                  onValueChange={(value) => setProcessPayload(prev => ({ ...prev, refund_mfs_account_id: value ? Number(value) : null }))}
                >
                  <SelectTrigger><SelectValue placeholder="Source: MFS Account" /></SelectTrigger>
                  <SelectContent>
                    {mfsAccounts.map((acc) => <SelectItem key={acc.id} value={String(acc.id)}>{acc.provider_name} - {acc.account_number}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}

              {selectedPaymentTypeName === 'Cash' && (
                <Select
                  value={String(processPayload.refund_cash_account_id || '')}
                  onValueChange={(value) => setProcessPayload(prev => ({ ...prev, refund_cash_account_id: value ? Number(value) : null }))}
                >
                  <SelectTrigger><SelectValue placeholder="Source: Cash Account" /></SelectTrigger>
                  <SelectContent>
                    {cashAccounts.map((acc) => <SelectItem key={acc.id} value={String(acc.id)}>{acc.branch_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setProcessDialogOpen(false)}>Cancel</Button>
                <Button onClick={() => selectedExchange && handleProcess(selectedExchange.id)} disabled={isProcessButtonDisabled}>
                  {actionLoading === selectedExchange?.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Confirm & Process
                </Button>
              </div>
            </>
          );
        })()
      ) : (
        <>
          <Alert>
            <AlertDescription>
              This exchange will add <strong>{formatCurrency(selectedExchange?.price_difference)}</strong> to the customer's due balance. No refund is necessary.
            </AlertDescription>
          </Alert>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setProcessDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => selectedExchange && handleProcess(selectedExchange.id)} disabled={actionLoading === selectedExchange?.id}>
              {actionLoading === selectedExchange?.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Confirm & Process
            </Button>
          </div>
        </>
      )}
    </div>
  </DialogContent>
</Dialog>
    </div>
  );
}