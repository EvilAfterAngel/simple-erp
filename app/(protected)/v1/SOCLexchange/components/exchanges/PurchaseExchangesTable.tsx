// app/v1/returnorexchange/components/exchanges/SaleExchangesTable.tsx
"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { MoreHorizontal, Search, Loader2, DollarSign, ArrowLeftRight, CheckCircle, XCircle, Clock } from "lucide-react";
import { useDebounce } from "use-debounce";

// Server Actions & Types
import { deleteSaleExchange, getSaleExchanges, approveSaleExchange, rejectSaleExchange, processSaleExchange } from "@/app/(protected)/v1/SOCLexchange/actions/PRactions";
import { SaleExchange, ExchangeStatus, PaymentStatus } from "../../types/PRtype";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationNext, PaginationEllipsis } from "@/components/ui/pagination";
import { formatDateTime, formatCurrency } from "@/lib/utils/utils";

// Status badge configuration
const getStatusBadgeConfig = (status: ExchangeStatus) => {
  const config = {
    pending_approval: { 
      variant: "secondary" as const, 
      icon: Clock, 
      label: "Pending Approval",
      className: "bg-yellow-100 text-yellow-800 border-yellow-200"
    },
    approved: { 
      variant: "default" as const, 
      icon: CheckCircle, 
      label: "Approved",
      className: "bg-blue-100 text-blue-800 border-blue-200"
    },
    rejected: { 
      variant: "destructive" as const, 
      icon: XCircle, 
      label: "Rejected",
      className: "bg-red-100 text-red-800 border-red-200"
    },
    processed: { 
      variant: "default" as const,
      icon: CheckCircle, 
      label: "Processed",
      className: "bg-green-100 text-green-800 border-green-200"
    }
  };
  return config[status];
};

// Payment status badge configuration
const getPaymentStatusBadgeConfig = (paymentStatus: PaymentStatus) => {
  const config = {
    pending: { 
      variant: "secondary" as const, 
      label: "Pending Payment",
      className: "bg-gray-100 text-gray-800 border-gray-200"
    },
    partial: { 
      variant: "outline" as const, 
      label: "Partially Paid",
      className: "bg-orange-100 text-orange-800 border-orange-200"
    },
    paid: { 
      variant: "default" as const, // Changed from "success" to "default"
      label: "Fully Paid",
      className: "bg-green-100 text-green-800 border-green-200"
    },
    overpaid: { 
      variant: "default" as const, 
      label: "Overpaid",
      className: "bg-purple-100 text-purple-800 border-purple-200"
    }
  };
  return config[paymentStatus];
};

const getPriceDifferenceVariant = (priceDifference: string): "default" | "secondary" | "destructive" | "outline" => {
  const value = parseFloat(priceDifference);
  if (value > 0) return "destructive";
  if (value < 0) return "default";
  return "outline";
};

const formatPriceDifference = (priceDifference: string): string => {
  const value = parseFloat(priceDifference);
  if (value > 0) return `+${formatCurrency(value)}`;
  if (value < 0) return `-${formatCurrency(Math.abs(value))}`;
  return "Even";
};

interface SaleExchangesTableProps {
  showFilters?: boolean;
  onExchangeUpdate?: () => void;
}

export default function SaleExchangesTable({ showFilters = true, onExchangeUpdate }: SaleExchangesTableProps) {
  const [exchanges, setExchanges] = useState<SaleExchange[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState<ExchangeStatus | 'all'>('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<PaymentStatus | 'all'>('all');
  const pageSize = 10;

  const fetchSaleExchanges = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getSaleExchanges(
        currentPage, 
        pageSize, 
        debouncedSearchTerm,
        'all', // exchanged filter
        statusFilter !== 'all' ? statusFilter : 'all',
        paymentStatusFilter !== 'all' ? paymentStatusFilter : 'all'
      );
      setExchanges(response.results || []);
      setTotalCount(response.count);
      setTotalPages(Math.ceil(response.count / pageSize));
    } catch (err: any) {
      setError(err.message || "Failed to load customer exchanges.");
      toast.error("Failed to load data", { description: err.message });
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearchTerm, statusFilter, paymentStatusFilter]);

  useEffect(() => {
    fetchSaleExchanges();
  }, [fetchSaleExchanges]);
  
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchTerm, statusFilter, paymentStatusFilter]);

  const handleDelete = useCallback(async (id: number) => {
    if (!confirm(`Are you sure you want to delete Customer Exchange #${id}? This action cannot be undone.`)) return;
    try {
      await deleteSaleExchange(id);
      toast.success(`Customer Exchange #${id} deleted successfully.`);
      fetchSaleExchanges();
      onExchangeUpdate?.();
    } catch (err: any) {
      toast.error(`Failed to delete Customer Exchange #${id}.`, { description: err.message });
    }
  }, [fetchSaleExchanges, onExchangeUpdate]);

  const handleApprove = useCallback(async (id: number) => {
    try {
      await approveSaleExchange(id, { action: 'approve', notes: 'Approved via dashboard' });
      toast.success(`Exchange #${id} approved successfully.`);
      fetchSaleExchanges();
      onExchangeUpdate?.();
    } catch (err: any) {
      toast.error(`Failed to approve exchange #${id}.`, { description: err.message });
    }
  }, [fetchSaleExchanges, onExchangeUpdate]);

  const handleReject = useCallback(async (id: number) => {
    const reason = prompt('Please enter rejection reason:');
    if (!reason) return;
    
    try {
      await rejectSaleExchange(id, { action: 'reject', rejection_reason: reason });
      toast.success(`Exchange #${id} rejected.`);
      fetchSaleExchanges();
      onExchangeUpdate?.();
    } catch (err: any) {
      toast.error(`Failed to reject exchange #${id}.`, { description: err.message });
    }
  }, [fetchSaleExchanges, onExchangeUpdate]);

  const handleProcess = useCallback(async (id: number) => {
    try {
      await processSaleExchange(id, { notes: 'Processed via dashboard' });
      toast.success(`Exchange #${id} processed successfully.`);
      fetchSaleExchanges();
      onExchangeUpdate?.();
    } catch (err: any) {
      toast.error(`Failed to process exchange #${id}.`, { description: err.message });
    }
  }, [fetchSaleExchanges, onExchangeUpdate]);
  
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
        setCurrentPage(page);
    }
  };

  const handleProcessPayment = (exchangeId: number) => {
    window.location.href = `/v1/returnorexchange/exchanges/${exchangeId}/payment`;
  };

  const StatusBadge = ({ exchange }: { exchange: SaleExchange }) => {
    const config = getStatusBadgeConfig(exchange.status);
    const Icon = config.icon;
    
    return (
      <Badge variant={config.variant} className={`flex items-center gap-1 ${config.className}`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const PaymentStatusBadge = ({ exchange }: { exchange: SaleExchange }) => {
    const config = getPaymentStatusBadgeConfig(exchange.payment_status);
    
    return (
      <Badge variant={config.variant} className={`text-xs ${config.className}`}>
        {config.label}
      </Badge>
    );
  };

  const paginationItems = useMemo(() => {
    const items = [];
    if (totalPages <= 5) {
        for (let i = 1; i <= totalPages; i++) items.push(i);
    } else {
        items.push(1);
        if (currentPage > 3) items.push('...');
        const start = Math.max(2, currentPage - 1);
        const end = Math.min(totalPages - 1, currentPage + 1);
        for (let i = start; i <= end; i++) items.push(i);
        if (currentPage < totalPages - 2) items.push('...');
        items.push(totalPages);
    }
    return items;
  }, [currentPage, totalPages]);

  // Summary statistics
  const stats = useMemo(() => {
    return {
      total: exchanges.length,
      pendingApproval: exchanges.filter(e => e.status === 'pending_approval').length,
      approved: exchanges.filter(e => e.status === 'approved').length,
      processed: exchanges.filter(e => e.status === 'processed').length,
      pendingPayment: exchanges.filter(e => 
        e.status === 'processed' && 
        e.payment_status === 'pending' && 
        e.requires_additional_payment
      ).length,
    };
  }, [exchanges]);

  return (
      <Card className="shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div className="flex-1">
                <CardTitle>Customer Exchanges</CardTitle>
                <CardDescription>
                  Manage product exchanges with approval workflow and payment tracking
                </CardDescription>
            </div>
            <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by customer, product, or invoice..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
        </CardHeader>

        {showFilters && (
          <CardContent className="border-b">
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Status:</span>
                <select 
                  className="border rounded px-2 py-1 text-sm"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as ExchangeStatus | 'all')}
                >
                  <option value="all">All Statuses</option>
                  <option value="pending_approval">Pending Approval</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="processed">Processed</option>
                </select>
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Payment:</span>
                <select 
                  className="border rounded px-2 py-1 text-sm"
                  value={paymentStatusFilter}
                  onChange={(e) => setPaymentStatusFilter(e.target.value as PaymentStatus | 'all')}
                >
                  <option value="all">All Payment Status</option>
                  <option value="pending">Pending Payment</option>
                  <option value="partial">Partially Paid</option>
                  <option value="paid">Fully Paid</option>
                </select>
              </div>
            </div>
          </CardContent>
        )}

        <CardContent>
          {isLoading && exchanges.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="mt-2 text-muted-foreground">Loading customer exchanges...</p>
            </div>
          ) : error ? (
            <div className="text-center h-64 flex flex-col justify-center items-center">
              <CardTitle className="text-destructive">An Error Occurred</CardTitle>
              <CardDescription className="text-destructive/80 mt-2">{error}</CardDescription>
            </div>
          ) : (
            <>
              {/* Summary Stats */}
              {exchanges.length > 0 && (
                <div className="mb-4 flex flex-wrap gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <Badge variant="outline">Total: {stats.total}</Badge>
                  </div>
                  {stats.pendingApproval > 0 && (
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-yellow-600" />
                      <Badge variant="secondary">Pending Approval: {stats.pendingApproval}</Badge>
                    </div>
                  )}
                  {stats.approved > 0 && (
                    <div className="flex items-center gap-1">
                      <CheckCircle className="h-3 w-3 text-blue-600" />
                      <Badge variant="outline">Approved: {stats.approved}</Badge>
                    </div>
                  )}
                  {stats.pendingPayment > 0 && (
                    <div className="flex items-center gap-1">
                      <DollarSign className="h-3 w-3 text-red-600" />
                      <Badge variant="destructive">Pending Payment: {stats.pendingPayment}</Badge>
                    </div>
                  )}
                </div>
              )}

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Returned Product</TableHead>
                    <TableHead>New Product</TableHead>
                    <TableHead>Price Difference</TableHead>
                    <TableHead>Exchange Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead><span className="sr-only">Actions</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {exchanges.length > 0 ? (
                    exchanges.map((exchange) => (
                      <TableRow key={exchange.id}>
                        <TableCell className="font-medium">
                          #{exchange.id}
                        </TableCell>
                        <TableCell className="font-medium">
                          {exchange.customer_name}
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="font-medium">{exchange.returned_product}</div>
                            <div className="text-xs text-muted-foreground">
                              Invoice: {exchange.returned_item_return.invoice_item.invoice.invoice_number}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="font-medium">{exchange.new_product}</div>
                            <div className="text-xs text-muted-foreground">
                              Invoice: {exchange.new_purchased_item.invoice.invoice_number}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <Badge variant={getPriceDifferenceVariant(exchange.price_difference)}>
                              {formatPriceDifference(exchange.price_difference)}
                            </Badge>
                            {exchange.requires_additional_payment && exchange.status === 'processed' && (
                              <div className="text-xs text-destructive font-medium">
                                {formatCurrency(parseFloat(exchange.remaining_payment))} due
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{formatDateTime(exchange.exchange_date)}</TableCell>
                        <TableCell>
                          <StatusBadge exchange={exchange} />
                          {exchange.rejection_reason && (
                            <div className="text-xs text-red-600 mt-1 max-w-[200px] truncate" title={exchange.rejection_reason}>
                              {exchange.rejection_reason}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <PaymentStatusBadge exchange={exchange} />
                          {exchange.amount_paid !== "0.00" && (
                            <div className="text-xs text-muted-foreground mt-1">
                              Paid: {formatCurrency(parseFloat(exchange.amount_paid))}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem asChild>
                                <Link href={`/v1/returnorexchange/exchanges/${exchange.id}`}>
                                  View Details
                                </Link>
                              </DropdownMenuItem>
                              
                              {/* Approval Workflow Actions */}
                              {exchange.status === 'pending_approval' && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem 
                                    onClick={() => handleApprove(exchange.id)}
                                    className="text-green-600"
                                  >
                                    <CheckCircle className="h-4 w-4 mr-2" />
                                    Approve Exchange
                                  </DropdownMenuItem>
                                  <DropdownMenuItem 
                                    onClick={() => handleReject(exchange.id)}
                                    className="text-red-600"
                                  >
                                    <XCircle className="h-4 w-4 mr-2" />
                                    Reject Exchange
                                  </DropdownMenuItem>
                                </>
                              )}

                              {exchange.status === 'approved' && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem 
                                    onClick={() => handleProcess(exchange.id)}
                                    className="text-blue-600"
                                  >
                                    <CheckCircle className="h-4 w-4 mr-2" />
                                    Process Exchange
                                  </DropdownMenuItem>
                                </>
                              )}

                              {/* Payment Actions */}
                              {exchange.requires_additional_payment && 
                               exchange.status === 'processed' && 
                               exchange.payment_status !== 'paid' && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem 
                                    onClick={() => handleProcessPayment(exchange.id)}
                                    className="text-green-600"
                                  >
                                    <DollarSign className="h-4 w-4 mr-2" />
                                    Process Payment
                                  </DropdownMenuItem>
                                </>
                              )}
                              
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                className="text-destructive focus:text-destructive" 
                                onClick={() => handleDelete(exchange.id)}
                              >
                                Delete Exchange
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={9} className="h-24 text-center">
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <ArrowLeftRight className="h-8 w-8 text-muted-foreground" />
                          <p className="text-muted-foreground">No customer exchanges found</p>
                          <p className="text-sm text-muted-foreground">
                            {searchTerm || statusFilter !== 'all' || paymentStatusFilter !== 'all' 
                              ? "Try adjusting your search terms or filters" 
                              : "Start by creating an exchange from a return"
                            }
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>

              {totalPages > 1 && (
                 <Pagination className="mt-6">
                    <PaginationContent>
                        <PaginationItem>
                            <PaginationPrevious 
                              onClick={() => handlePageChange(currentPage - 1)} 
                              aria-disabled={currentPage === 1} 
                              className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                            />
                        </PaginationItem>
                        {paginationItems.map((item, index) => (
                           <PaginationItem key={index}>
                                {item === '...' ? (
                                    <PaginationEllipsis />
                                ) : (
                                    <PaginationLink 
                                      onClick={() => handlePageChange(item as number)} 
                                      isActive={currentPage === item}
                                      className="cursor-pointer"
                                    >
                                        {item}
                                    </PaginationLink>
                                )}
                            </PaginationItem>
                        ))}
                        <PaginationItem>
                            <PaginationNext 
                              onClick={() => handlePageChange(currentPage + 1)} 
                              aria-disabled={currentPage === totalPages} 
                              className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                            />
                        </PaginationItem>
                    </PaginationContent>
                </Pagination>
              )}
            </>
          )}
        </CardContent>
      </Card>
  );
}