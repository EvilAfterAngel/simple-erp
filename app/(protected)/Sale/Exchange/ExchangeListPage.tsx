// app/(protected)/Sale/Exchange/ExchangeListPage.tsx
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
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
import { Loader2, Search, MoreHorizontal, FileText, RefreshCw, CheckCircle, XCircle, PlusCircle, ChevronLeft, ChevronRight, ArrowRight, Ban } from 'lucide-react';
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
import { useAuth } from "@/context/AuthContext";
import { Separator } from '@/components/ui/separator';

// Configuration for status badges with better styling
const STATUS_CONFIG: Record<ExchangeStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; className: string }> = {
  pending_approval: {
    label: 'Pending Approval',
    variant: 'secondary',
    className: 'bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-200'
  },
  approved: {
    label: 'Approved',
    variant: 'outline',
    className: 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200'
  },
  rejected: {
    label: 'Rejected',
    variant: 'destructive',
    className: 'bg-red-100 text-red-800 border-red-200 hover:bg-red-200'
  },
  processed: {
    label: 'Processed',
    variant: 'default',
    className: 'bg-green-100 text-green-800 border-green-200 hover:bg-green-200'
  },
};

type TabType = 'all' | 'pending_approval' | 'approved' | 'processed';

export default function ExchangeListPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabType) || 'all';

  // --- PERMISSIONS ---
  const { can, loading: authLoading } = useAuth();

  const canCreate = useMemo(() => can('add'), [can]);
  const canApproveRejectProcess = useMemo(() => can('change'), [can]);
  const canViewDetails = useMemo(() => can('view'), [can]);
  // --- END OF PERMISSIONS ---

  // Component State
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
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

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setPage(1); // Reset to first page on search
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch exchanges based on current filters
  const fetchExchanges = useCallback(async () => {
    if (authLoading) return;

    try {
      setLoading(true);
      setError(null);
      const response: ExchangeListResponse = await getExchanges(page, pageSize, debouncedSearchTerm, activeTab);
      setExchanges(response.results);
      setTotalCount(response.count);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch exchanges';
      setError(errorMessage);
      toast.error("Failed to load exchanges", { description: errorMessage });
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, pageSize, debouncedSearchTerm, authLoading]);

  // Effects
  useEffect(() => {
    fetchExchanges();
  }, [fetchExchanges]);

  useEffect(() => {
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
        console.error("Error loading form data:", err);
        toast.error("Failed to load payment data for processing exchanges.");
      }
    };

    if (!authLoading) {
      loadFormData();
    }
  }, [authLoading]);

  // Update URL when tab changes
  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    params.set('tab', activeTab);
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
      toast.error("Error", { description: errorMessage });
    } finally {
      setActionLoading(null);
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);
  const isCredit = selectedExchange && parseFloat(selectedExchange.price_difference) < 0;

  if (authLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!canViewDetails && !canCreate) {
    return (
      <div className="container mx-auto py-6 space-y-6">
        <Alert variant="destructive">
          <AlertDescription>
            <p className="font-bold">Access Denied</p>
            <p>You do not have permission to view the Exchange Management page.</p>
          </AlertDescription>
        </Alert>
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
          {canCreate && (
            <Button onClick={() => router.push('/Sale/Exchange/create')} className="gap-2">
              <PlusCircle className="h-4 w-4" /> Create Exchange
            </Button>
          )}
          <Button
            onClick={fetchExchanges}
            variant="outline"
            className="gap-2"
            disabled={loading || authLoading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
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
                  onClick={() => {
                    setActiveTab(tab);
                    setPage(1);
                    setSearchTerm('');
                  }}
                  className="capitalize"
                >
                  {tab.replace(/_/g, ' ')}
                </Button>
              ))}
            </div>
            <div className="relative flex-1 sm:flex-none sm:min-w-[300px]">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by invoice #, customer..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : exchanges.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p className="text-lg">No exchanges found.</p>
              {canCreate && (
                <Button
                  variant="link"
                  onClick={() => router.push('/Sale/Exchange/create')}
                  className="mt-2"
                >
                  Create your first exchange
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[100px]">ID</TableHead>
                      <TableHead>Invoice</TableHead>
                      <TableHead>Items Exchanged</TableHead>
                      <TableHead className="text-right">Price Difference</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {exchanges.map((exchange) => {
                      const priceDiff = parseFloat(exchange.price_difference);
                      return (
                        <TableRow key={exchange.id} className="hover:bg-muted/50">
                          <TableCell className="font-medium">#{exchange.id}</TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{exchange.invoice.invoice_number}</p>
                              <p className="text-xs text-muted-foreground">
                                {exchange.invoice.customer.customer_name}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 text-sm">
                              <span className="font-medium">
                                {exchange.returned_quantity}x {exchange.returned_item.product.product_name}
                              </span>
                              <ArrowRight className="h-3 w-3 text-muted-foreground" />
                              <span className="font-medium">
                                {exchange.new_quantity}x {exchange.new_product.product_name}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <span className={priceDiff < 0 ? 'text-green-600 font-medium' : 'text-orange-600 font-medium'}>
                              {priceDiff >= 0 ? '+' : ''}{formatCurrency(priceDiff)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={STATUS_CONFIG[exchange.status].variant}
                              className={STATUS_CONFIG[exchange.status].className}
                            >
                              {STATUS_CONFIG[exchange.status].label}
                            </Badge>
                          </TableCell>
                          <TableCell>{formatDate(exchange.created_at || '')}</TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuSeparator />

                                {canViewDetails && (
                                  <DropdownMenuItem onClick={() => setSelectedExchange(exchange)}>
                                    <FileText className="h-4 w-4 mr-2" />
                                    View Details
                                  </DropdownMenuItem>
                                )}

                                {canApproveRejectProcess && exchange.status === 'pending_approval' && (
                                  <>
                                    <DropdownMenuItem
                                      onClick={() => handleApprove(exchange.id)}
                                      disabled={actionLoading === exchange.id}
                                      className="text-green-600 focus:text-green-600"
                                    >
                                      <CheckCircle className="h-4 w-4 mr-2" />
                                      {actionLoading === exchange.id ? 'Approving...' : 'Approve'}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setSelectedExchange(exchange);
                                        setRejectDialogOpen(true);
                                      }}
                                      className="text-red-600 focus:text-red-600"
                                    >
                                      <XCircle className="h-4 w-4 mr-2" />
                                      Reject
                                    </DropdownMenuItem>
                                  </>
                                )}

                                {canApproveRejectProcess && exchange.status === 'approved' && (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSelectedExchange(exchange);
                                      setProcessDialogOpen(true);
                                    }}
                                    className="text-blue-600 focus:text-blue-600"
                                  >
                                    <CheckCircle className="h-4 w-4 mr-2" />
                                    Process Exchange
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between space-x-2 py-4">
                  <div className="text-sm text-muted-foreground">
                    Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, totalCount)} of {totalCount} exchanges
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(page - 1)}
                      disabled={page <= 1}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                    </Button>
                    <div className="flex items-center space-x-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum = page;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (page <= 3) {
                          pageNum = i + 1;
                        } else if (page >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = page - 2 + i;
                        }

                        return (
                          <Button
                            key={i}
                            variant={page === pageNum ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setPage(pageNum)}
                            className="w-9"
                          >
                            {pageNum}
                          </Button>
                        );
                      })}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(page + 1)}
                      disabled={page >= totalPages}
                    >
                      Next <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Details Dialog */}
      <Dialog
        open={!!selectedExchange && !rejectDialogOpen && !processDialogOpen}
        onOpenChange={(isOpen) => !isOpen && setSelectedExchange(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Exchange Details #{selectedExchange?.id}</DialogTitle>
            <DialogDescription>
              Created on {selectedExchange && formatDate(selectedExchange.created_at || '')}
            </DialogDescription>
          </DialogHeader>

          {selectedExchange && (
            <div className="grid gap-6 py-4">
              {/* Header Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Invoice</h4>
                  <p className="text-lg font-semibold">{selectedExchange.invoice.invoice_number}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Customer</h4>
                  <p className="text-lg font-semibold">{selectedExchange.invoice.customer.customer_name}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Status</h4>
                  <Badge
                    variant={STATUS_CONFIG[selectedExchange.status].variant}
                    className={STATUS_CONFIG[selectedExchange.status].className}
                  >
                    {STATUS_CONFIG[selectedExchange.status].label}
                  </Badge>
                </div>
              </div>

              <Separator />

              {/* Items Exchange */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <h4 className="font-semibold text-red-600">Item Returned</h4>
                  <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                    <p className="font-medium">{selectedExchange.returned_item.product.product_name}</p>
                    <p className="text-sm text-muted-foreground">SKU: {selectedExchange.returned_item.product.product_sku}</p>
                    <div className="flex justify-between mt-2 text-sm">
                      <span>Quantity: {selectedExchange.returned_quantity}</span>
                      <span>Unit Price: {formatCurrency(parseFloat(selectedExchange.returned_item.unit_cost))}</span>
                    </div>
                    <div className="flex justify-between mt-1 font-medium">
                      <span>Total Value:</span>
                      <span>{formatCurrency(parseFloat(selectedExchange.returned_item.unit_cost) * selectedExchange.returned_quantity)}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-semibold text-green-600">New Item</h4>
                  <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                    <p className="font-medium">{selectedExchange.new_product.product_name}</p>
                    <p className="text-sm text-muted-foreground">SKU: {selectedExchange.new_product.product_sku}</p>
                    <div className="flex justify-between mt-2 text-sm">
                      <span>Quantity: {selectedExchange.new_quantity}</span>
                      <span>Unit Price: {formatCurrency(selectedExchange.new_product.current_selling_price || 0)}</span>
                    </div>
                    <div className="flex justify-between mt-1 font-medium">
                      <span>Total Value:</span>
                      <span>{formatCurrency((selectedExchange.new_product.current_selling_price || 0) * selectedExchange.new_quantity)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Financial Summary */}
              <div>
                <h4 className="font-semibold mb-2">Financial Summary</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">Return Value</p>
                    <p className="text-lg font-semibold text-red-600">
                      {formatCurrency(parseFloat(selectedExchange.returned_item.unit_cost) * selectedExchange.returned_quantity)}
                    </p>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">New Item Value</p>
                    <p className="text-lg font-semibold text-green-600">
                      {formatCurrency((selectedExchange.new_product.current_selling_price || 0) * selectedExchange.new_quantity)}
                    </p>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">Price Difference</p>
                    <p className={`text-lg font-semibold ${parseFloat(selectedExchange.price_difference) < 0 ? 'text-green-600' : 'text-orange-600'
                      }`}>
                      {parseFloat(selectedExchange.price_difference) >= 0 ? '+' : ''}
                      {formatCurrency(selectedExchange.price_difference)}
                    </p>
                  </div>
                </div>
              </div>

              {selectedExchange.notes && (
                <>
                  <Separator />
                  <div>
                    <h4 className="font-semibold mb-2">Notes</h4>
                    <p className="text-muted-foreground bg-muted p-3 rounded-lg">
                      {selectedExchange.notes}
                    </p>
                  </div>
                </>
              )}

              {selectedExchange.status === 'rejected' && selectedExchange.rejection_reason && (
                <>
                  <Separator />
                  <Alert variant="destructive">
                    <AlertDescription>
                      <strong>Rejection Reason:</strong> {selectedExchange.rejection_reason}
                    </AlertDescription>
                  </Alert>
                </>
              )}

              {selectedExchange.approved_by_email && (
                <>
                  <Separator />
                  <div className="text-sm text-muted-foreground">
                    <p>
                      {selectedExchange.status === 'rejected' ? 'Rejected' : 'Approved'} by: {selectedExchange.approved_by_email}
                      {selectedExchange.approved_at && ` on ${formatDate(selectedExchange.approved_at)}`}
                    </p>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Exchange #{selectedExchange?.id}</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this exchange request.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Input
              placeholder="Enter rejection reason..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => selectedExchange && handleReject(selectedExchange.id)}
                disabled={!rejectionReason.trim() || actionLoading === selectedExchange?.id}
              >
                {actionLoading === selectedExchange?.id && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Confirm Rejection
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
            <DialogDescription>
              Complete the exchange and handle any financial adjustments.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {isCredit ? (
              <>
                <Alert>
                  <AlertDescription>
                    This exchange results in a credit of <strong>{formatCurrency(selectedExchange?.price_difference)}</strong> to the customer. Please provide refund details.
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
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
                    <SelectTrigger>
                      <SelectValue placeholder="Select Payment Type" />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentTypes.map((pt) => (
                        <SelectItem key={pt.id} value={String(pt.id)}>
                          {pt.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {(() => {
                    const selectedPaymentType = paymentTypes.find(
                      (pt) => pt.id === processPayload.refund_payment_type_id
                    );
                    const selectedPaymentTypeName = selectedPaymentType?.name;

                    const BANK_PAYMENT_TYPES = new Set([
                      'Bank Transfer', 'Card', 'Cheque', 'Cheque Deposits'
                    ]);

                    if (selectedPaymentTypeName && BANK_PAYMENT_TYPES.has(selectedPaymentTypeName)) {
                      return (
                        <Select
                          value={String(processPayload.refund_bank_account_id || '')}
                          onValueChange={(value) => setProcessPayload(prev => ({
                            ...prev,
                            refund_bank_account_id: value ? Number(value) : null
                          }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select Bank Account" />
                          </SelectTrigger>
                          <SelectContent>
                            {bankAccounts.map((acc) => (
                              <SelectItem key={acc.id} value={String(acc.id)}>
                                {acc.account_name} - {acc.account_number}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      );
                    }

                    if (selectedPaymentTypeName === 'Mobile Payment') {
                      return (
                        <Select
                          value={String(processPayload.refund_mfs_account_id || '')}
                          onValueChange={(value) => setProcessPayload(prev => ({
                            ...prev,
                            refund_mfs_account_id: value ? Number(value) : null
                          }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select MFS Account" />
                          </SelectTrigger>
                          <SelectContent>
                            {mfsAccounts.map((acc) => (
                              <SelectItem key={acc.id} value={String(acc.id)}>
                                {acc.provider_name} - {acc.account_number}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      );
                    }

                    if (selectedPaymentTypeName === 'Cash') {
                      return (
                        <Select
                          value={String(processPayload.refund_cash_account_id || '')}
                          onValueChange={(value) => setProcessPayload(prev => ({
                            ...prev,
                            refund_cash_account_id: value ? Number(value) : null
                          }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select Cash Account" />
                          </SelectTrigger>
                          <SelectContent>
                            {cashAccounts.map((acc) => (
                              <SelectItem key={acc.id} value={String(acc.id)}>
                                {acc.branch_name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      );
                    }

                    return null;
                  })()}
                </div>
              </>
            ) : (
              <Alert>
                <AlertDescription>
                  This exchange will add <strong>{formatCurrency(selectedExchange?.price_difference)}</strong> to the customer's due balance. No refund is necessary.
                </AlertDescription>
              </Alert>
            )}

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setProcessDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => selectedExchange && handleProcess(selectedExchange.id)}
                disabled={actionLoading === selectedExchange?.id}
              >
                {actionLoading === selectedExchange?.id && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Confirm & Process
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}