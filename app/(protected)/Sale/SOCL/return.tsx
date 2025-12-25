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
import { Loader2, Search, MoreHorizontal, FileText, RefreshCw, CheckCircle, XCircle, PlusCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import {
  getSaleReturns,
  getPendingApprovalReturns,
  getApprovedReturns,
  getProcessedReturns,
  manageSaleReturnApproval,
  processSaleRefund,
  getReturnReceipt,
  getPaymentTypes,
  getBankAccounts,
  getMFSAccounts,
  getCashAccounts,
} from './actions/actions';
import {
  RefundMethod,
  Return,
  ReturnListResponse,
  ReturnStatus,
  ProcessRefundPayload,
  RefundReceipt,
  PaymentType,
  BankAccount,
  MFSAccount,
  CashAccount
} from './types/types';
import { formatCurrency, formatDate } from '@/lib/utils/utils';
import { useAuth } from "@/context/AuthContext"; // Import the permissions hook

const STATUS_CONFIG: Record<ReturnStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  pending_approval: { label: 'Pending Approval', variant: 'secondary' },
  approved: { label: 'Approved', variant: 'outline' },
  rejected: { label: 'Rejected', variant: 'destructive' },
  processed: { label: 'Refund Processed', variant: 'default' },
};

const REFUND_METHOD_CONFIG: Record<RefundMethod, string> = {
  original: 'Original Method',
  cash: 'Cash',
  adjust_due: 'Adjust Due',
};

type TabType = 'all' | 'pending_approval' | 'approved' | 'processed';

export default function ReturnManagementPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabType) || 'all';

  // --- PERMISSIONS START ---
  const { can, loading: authLoading } = useAuth();
  
  // Mapping permissions based on AuthContext.tsx logic:
  // User can create if they have 'add' permission.
  const canCreateReturn = useMemo(() => can('add'), [can]);
  // Manager/Admin roles typically need 'change' (approve/process) and 'delete'
  const canManageReturns = useMemo(() => can('change') || can('delete'), [can]); 
  const canApproveOrProcess = useMemo(() => can('change'), [can]);
  const canDelete = useMemo(() => can('delete'), [can]);
  // --- PERMISSIONS END ---

  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [returns, setReturns] = useState<Return[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [refundMethodFilter, setRefundMethodFilter] = useState<RefundMethod | 'all'>('all');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedReturn, setSelectedReturn] = useState<Return | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [receiptDialogOpen, setReceiptDialogOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<RefundReceipt | null>(null);
  const [processRefundDialogOpen, setProcessRefundDialogOpen] = useState(false);

  const [refundPayload, setRefundPayload] = useState<ProcessRefundPayload>({
    refund_method: 'original',
    payment_type: undefined,
  });

  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [mfsAccounts, setMfsAccounts] = useState<MFSAccount[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);
  
  const isPageLoading = loading || authLoading;

  const fetchReturns = async () => {
    if (authLoading) return; // Wait for auth context to load
    try {
      setLoading(true);
      setError(null);
      let response: ReturnListResponse;
      switch (activeTab) {
        case 'pending_approval':
          response = await getPendingApprovalReturns(page, pageSize);
          break;
        case 'approved':
          response = await getApprovedReturns(page, pageSize);
          break;
        case 'processed':
          response = await getProcessedReturns(page, pageSize);
          break;
        default:
          // Note: The original implementation filtered by searchTerm/refundMethodFilter only in the 'all' tab.
          response = await getSaleReturns(page, pageSize, searchTerm, 'all', refundMethodFilter);
      }
      setReturns(response.results);
      setTotalCount(response.count);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch returns';
      setError(errorMessage);
      toast.error("Failed to load returns", { description: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReturns();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, page, searchTerm, refundMethodFilter, authLoading]); // Added authLoading dependency

  const loadFormData = async () => {
    try {
      const [pTypes, bAccounts, mAccounts, cAccounts] = await Promise.all([
        getPaymentTypes(),
        getBankAccounts(),
        getMFSAccounts(),
        getCashAccounts(),
      ]);
      setPaymentTypes(pTypes);
      setBankAccounts(bAccounts);
      setMfsAccounts(mAccounts);
      setCashAccounts(cAccounts);
    } catch (err) {
      setError("Failed to load required data for processing refunds.");
      console.error("Error loading form data:", err);
    }
  };
    
  useEffect(() => {
    if (!authLoading) {
        loadFormData();
    }
  }, [authLoading]);

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (activeTab !== 'all') {
      params.set('tab', activeTab);
    } else {
      params.delete('tab');
    }
    // Only push if pathname changes, or parameters change to avoid unnecessary re-renders
    const newUrl = params.toString() ? `?${params.toString()}` : window.location.pathname;
    if (window.location.search !== newUrl.substring(newUrl.indexOf('?'))) {
        router.replace(newUrl);
    }
  }, [activeTab, searchParams, router]);

  const handleApprove = async (returnId: number) => {
    if (!canApproveOrProcess) {
      toast.error("Permission Denied", { description: "You are not authorized to approve returns." });
      return;
    }
    try {
      setActionLoading(returnId);
      await manageSaleReturnApproval(returnId, { action: 'approve' });
      toast.success("Return approved successfully.");
      await fetchReturns();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to approve return';
      setError(errorMessage);
      toast.error("Error", { description: errorMessage });
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (returnId: number) => {
    if (!canApproveOrProcess) {
      toast.error("Permission Denied", { description: "You are not authorized to reject returns." });
      return;
    }
    if (!rejectionReason.trim()) {
      setError('Rejection reason is required');
      toast.error('Validation Error', { description: 'Rejection reason is required.' });
      return;
    }
    try {
      setActionLoading(returnId);
      await manageSaleReturnApproval(returnId, { action: 'reject', rejection_reason: rejectionReason });
      setRejectDialogOpen(false);
      setRejectionReason('');
      toast.success("Return rejected successfully.");
      await fetchReturns();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reject return';
      setError(errorMessage);
      toast.error("Error", { description: errorMessage });
    } finally {
      setActionLoading(null);
    }
  };

  const handleProcessRefund = async (returnId: number) => {
    if (!canApproveOrProcess) {
      toast.error("Permission Denied", { description: "You are not authorized to process refunds." });
      return;
    }
    
    const currentReturn = returns.find(r => r.id === returnId);
    if (!currentReturn) return;

    if (refundPayload.refund_method !== 'adjust_due') {
      if (!refundPayload.payment_type) {
        setError('Payment type is required for this refund method.');
        toast.error("Validation Error", { description: "Payment type is required." });
        return;
      }
      // Check for exactly one source account if not adjusting due
      const sourceAccountSelected = [
          refundPayload.bank_account_id, 
          refundPayload.mfs_account_id, 
          refundPayload.cash_account_id
      ].filter(id => id != null && id !== 0).length;

      if (sourceAccountSelected !== 1) {
        setError('You must select exactly one source account (Bank, MFS, or Cash) for direct refunds.');
        toast.error("Validation Error", { description: "You must select exactly one source account." });
        return;
      }
    }
    
    try {
      setActionLoading(returnId);
      await processSaleRefund(returnId, refundPayload);
      setProcessRefundDialogOpen(false);
      setRefundPayload({ refund_method: 'original' });
      toast.success("Refund processed successfully!");
      await fetchReturns();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to process refund';
      setError(errorMessage);
      toast.error("Error", { description: errorMessage });
    } finally {
      setActionLoading(null);
    }
  };

  const handleViewReceipt = async (returnId: number) => {
    try {
      const receipt = await getReturnReceipt(returnId);
      setReceiptData(receipt);
      setReceiptDialogOpen(true);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch receipt';
      setError(errorMessage);
      toast.error("Error", { description: errorMessage });
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  if (authLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }
  
  // Fallback if user cannot even view the list
  if (!can('view') && !canCreateReturn && !canManageReturns) {
     return (
        <div className="container mx-auto py-6 space-y-6">
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mt-6" role="alert">
                <p className="font-bold">Access Denied</p>
                <p className="block sm:inline">You do not have permission to view the Return Management page.</p>
            </div>
        </div>
    );
  }


  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Return Management</h1>
          <p className="text-muted-foreground">Manage product returns and refund processing</p>
        </div>
        <div className="flex gap-2">
          {canCreateReturn && (
            <Button onClick={() => router.push('/Sale/SOCL/create')} className="gap-2">
              <PlusCircle className="h-4 w-4" /> Create Return
            </Button>
          )}
          <Button onClick={fetchReturns} variant="outline" className="gap-2" disabled={isPageLoading}>
            <RefreshCw className={`h-4 w-4 ${isPageLoading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex space-x-1 flex-wrap">
              {(['all', 'pending_approval', 'approved', 'processed'] as TabType[]).map((tab) => (
                <Button 
                    key={tab} 
                    variant={activeTab === tab ? 'default' : 'ghost'} 
                    onClick={() => { setActiveTab(tab); setPage(1); }} 
                    className="capitalize"
                >
                  {tab.replace(/_/g, ' ')}
                </Button>
              ))}
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:flex-none">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search returns..." className="pl-8" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </div>
              <Select value={refundMethodFilter} onValueChange={(value: RefundMethod | 'all') => { setRefundMethodFilter(value); setPage(1); }}>
                <SelectTrigger className="w-[180px]"><SelectValue placeholder="Refund Method" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Methods</SelectItem>
                  {Object.entries(REFUND_METHOD_CONFIG).map(([value, label]) => (<SelectItem key={value} value={value}>{label}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {error && (<Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>)}
          {isPageLoading ? (<div className="flex justify-center items-center py-8"><Loader2 className="h-8 w-8 animate-spin" /></div>
          ) : returns.length === 0 ? (<div className="text-center py-8 text-muted-foreground">No returns found</div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Return ID</TableHead>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Refund Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Return Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {returns.map((returnItem) => (
                    <TableRow key={returnItem.id}>
                      <TableCell className="font-medium">#{returnItem.id}</TableCell>
                      <TableCell>{returnItem.invoice_number}</TableCell>
                      <TableCell>{returnItem.customer_name}</TableCell>
                      <TableCell>{returnItem.product_name}</TableCell>
                      <TableCell>{formatCurrency(returnItem.total_returned_value)}</TableCell>
                      <TableCell>{REFUND_METHOD_CONFIG[returnItem.refund_method]}</TableCell>
                      <TableCell><Badge variant={STATUS_CONFIG[returnItem.status].variant}>{STATUS_CONFIG[returnItem.status].label}</Badge></TableCell>
                      <TableCell>{formatDate(returnItem.return_date)}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => setSelectedReturn(returnItem)}><FileText className="h-4 w-4 mr-2" /> View Details</DropdownMenuItem>
                            
                            {canApproveOrProcess && <DropdownMenuSeparator />}
                            
                            {canApproveOrProcess && returnItem.status === 'pending_approval' && (
                              <>
                                <DropdownMenuItem onClick={() => handleApprove(returnItem.id)} disabled={actionLoading === returnItem.id}><CheckCircle className="h-4 w-4 mr-2" /> {actionLoading === returnItem.id ? 'Approving...' : 'Approve'}</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => { setSelectedReturn(returnItem); setRejectDialogOpen(true); }}><XCircle className="h-4 w-4 mr-2" /> Reject</DropdownMenuItem>
                              </>
                            )}
                            {canApproveOrProcess && returnItem.status === 'approved' && returnItem.can_process_refund && (
                              <DropdownMenuItem onClick={() => { setSelectedReturn(returnItem); setProcessRefundDialogOpen(true); }}><CheckCircle className="h-4 w-4 mr-2" /> Process Refund</DropdownMenuItem>
                            )}
                            {returnItem.status === 'processed' && (<DropdownMenuItem onClick={() => handleViewReceipt(returnItem.id)}><FileText className="h-4 w-4 mr-2" /> View Receipt</DropdownMenuItem>)}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="flex items-center justify-end space-x-2 py-4">
                <Button variant="outline" size="sm" onClick={() => setPage(page - 1)} disabled={page <= 1}>
                  <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                </Button>
                <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
                <Button variant="outline" size="sm" onClick={() => setPage(page + 1)} disabled={page >= totalPages}>
                  Next <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Details Dialog */}
      <Dialog open={!!selectedReturn && !rejectDialogOpen && !processRefundDialogOpen && !receiptDialogOpen} onOpenChange={(isOpen) => !isOpen && setSelectedReturn(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader><DialogTitle>Return Details for #{selectedReturn?.id}</DialogTitle></DialogHeader>
          {selectedReturn && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold">Return Information</h4>
                  <p>Status: <Badge variant={STATUS_CONFIG[selectedReturn.status].variant}>{STATUS_CONFIG[selectedReturn.status].label}</Badge></p>
                  <p>Return Date: {formatDate(selectedReturn.return_date)}</p>
                </div>
                <div>
                  <h4 className="font-semibold">Invoice Information</h4>
                  <p>Invoice: {selectedReturn.invoice_number}</p>
                  <p>Customer: {selectedReturn.customer_name}</p>
                  <p>Refund Method: {REFUND_METHOD_CONFIG[selectedReturn.refund_method]}</p>
                </div>
              </div>
              <div>
                <h4 className="font-semibold">Product Details</h4>
                <p>Product: {selectedReturn.product_name}</p>
                <p>Return Amount: {formatCurrency(selectedReturn.total_returned_value)}</p>
              </div>
              <div><h4 className="font-semibold">Return Reason</h4><p className="text-muted-foreground">{selectedReturn.return_reason}</p></div>
              {selectedReturn.notes && (<div><h4 className="font-semibold">Notes</h4><p className="text-muted-foreground">{selectedReturn.notes}</p></div>)}
              {selectedReturn.status === 'rejected' && selectedReturn.rejection_reason && (<Alert variant="destructive"><AlertDescription><strong>Rejection Reason:</strong> {selectedReturn.rejection_reason}</AlertDescription></Alert>)}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Return #{selectedReturn?.id}</DialogTitle>
            <DialogDescription>Please provide a reason for rejecting this return request.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Input placeholder="Enter rejection reason..." value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
              <Button variant="destructive" onClick={() => selectedReturn && handleReject(selectedReturn.id)} disabled={!rejectionReason.trim() || actionLoading === selectedReturn?.id}>
                {actionLoading === selectedReturn?.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Confirm Rejection
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Process Refund Dialog */}
      <Dialog open={processRefundDialogOpen} onOpenChange={setProcessRefundDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Process Refund for Return #{selectedReturn?.id}</DialogTitle>
            <DialogDescription>Select the method and source account. Refund amount: <strong>{formatCurrency(selectedReturn?.total_returned_value)}</strong></DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Select value={refundPayload.refund_method} onValueChange={(value: RefundMethod) => setRefundPayload({ refund_method: value, payment_type: undefined, bank_account_id: undefined, mfs_account_id: undefined, cash_account_id: undefined })}>
              <SelectTrigger><SelectValue placeholder="Select Refund Method" /></SelectTrigger>
              <SelectContent>{Object.entries(REFUND_METHOD_CONFIG).map(([value, label]) => (<SelectItem key={value} value={value as RefundMethod}>{label}</SelectItem>))}</SelectContent>
            </Select>

            {refundPayload.refund_method !== 'adjust_due' && (
              <>
                <Select value={String(refundPayload.payment_type || '')} onValueChange={(value) => setRefundPayload(prev => ({ ...prev, payment_type: Number(value), bank_account_id: undefined, mfs_account_id: undefined, cash_account_id: undefined }))}>
                  <SelectTrigger><SelectValue placeholder="Select Payment Type" /></SelectTrigger>
                  <SelectContent>{paymentTypes.map((pt) => <SelectItem key={pt.id} value={String(pt.id)}>{pt.name}</SelectItem>)}</SelectContent>
                </Select>

                {/* Bank Account Selection */}
                <Select value={String(refundPayload.bank_account_id || '')} onValueChange={(value) => setRefundPayload(prev => ({ 
                    ...prev, 
                    bank_account_id: value ? Number(value) : undefined, 
                    mfs_account_id: undefined, 
                    cash_account_id: undefined 
                }))}>
                  <SelectTrigger><SelectValue placeholder="Source: Bank Account (Select one)" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={String(0)} disabled>--- Bank Accounts ---</SelectItem>
                    {bankAccounts.map((acc) => <SelectItem key={acc.id} value={String(acc.id)}>{acc.account_name} - {acc.account_number}</SelectItem>)}
                  </SelectContent>
                </Select>

                {/* MFS Account Selection */}
                <Select value={String(refundPayload.mfs_account_id || '')} onValueChange={(value) => setRefundPayload(prev => ({ 
                    ...prev, 
                    mfs_account_id: value ? Number(value) : undefined, 
                    bank_account_id: undefined, 
                    cash_account_id: undefined 
                }))}>
                  <SelectTrigger><SelectValue placeholder="Source: MFS Account (Select one)" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={String(0)} disabled>--- MFS Accounts ---</SelectItem>
                    {mfsAccounts.map((acc) => <SelectItem key={acc.id} value={String(acc.id)}>{acc.provider_name} - {acc.account_number}</SelectItem>)}
                  </SelectContent>
                </Select>

                {/* Cash Account Selection */}
                <Select
                  value={String(refundPayload.cash_account_id || '')}
                  onValueChange={(value) => setRefundPayload(prev => ({ 
                    ...prev, 
                    cash_account_id: value ? Number(value) : undefined, 
                    bank_account_id: undefined, 
                    mfs_account_id: undefined 
                  }))}
                >
                  <SelectTrigger><SelectValue placeholder="Source: Cash Account (Select one)" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={String(0)} disabled>--- Cash Accounts ---</SelectItem>
                    {cashAccounts.map((acc) => (
                      <SelectItem key={acc.id} value={String(acc.id)}>
                        {acc.branch_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </>
            )}

            <Input placeholder="Optional notes..." value={refundPayload.notes || ''} onChange={(e) => setRefundPayload(prev => ({ ...prev, notes: e.target.value }))} />

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setProcessRefundDialogOpen(false)}>Cancel</Button>
              <Button onClick={() => selectedReturn && handleProcessRefund(selectedReturn.id)} disabled={actionLoading === selectedReturn?.id}>
                {actionLoading === selectedReturn?.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Confirm Refund
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Receipt Dialog */}
      <Dialog open={receiptDialogOpen} onOpenChange={setReceiptDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Refund Receipt</DialogTitle>
            <DialogDescription>A summary of the processed refund.</DialogDescription>
          </DialogHeader>
          {receiptData && (
            <div className="space-y-4 py-4 text-sm">
              <div className="grid grid-cols-2 gap-4 border-b pb-4">
                <div><strong>Receipt No:</strong> {receiptData.receipt_number || 'N/A (Adjusted on Ledger)'}</div>
                <div className="text-right font-semibold text-lg"><strong>Amount:</strong> {formatCurrency(receiptData.amount)}</div>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                <div><strong>Customer:</strong> {receiptData.customer_name}</div>
                <div><strong>Branch:</strong> {receiptData.branch_name || 'N/A'}</div>
                <div><strong>Payment Type:</strong> {receiptData.payment_type_name || 'N/A'}</div>
                <div><strong>Refund Method:</strong> {REFUND_METHOD_CONFIG[receiptData.refund_method as RefundMethod] || receiptData.refund_method}</div>
                <div><strong>Issued By:</strong> {receiptData.issued_by || 'N/A'}</div>
                <div><strong>Issued At:</strong> {formatDate(receiptData.issued_at || receiptData.processed_at)}</div>
              </div>
              <div className="border-t pt-4">
                <p><strong>Return for Invoice:</strong> {receiptData.invoice_number}</p>
                <p><strong>Product:</strong> {receiptData.product_name}</p>
                <p><strong>Reason:</strong> {receiptData.return_reason}</p>
              </div>
              {receiptData.notes && (<div className="border-t pt-4"><strong>Notes:</strong> {receiptData.notes}</div>)}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}