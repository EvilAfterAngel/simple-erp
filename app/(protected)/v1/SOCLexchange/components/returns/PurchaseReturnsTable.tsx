// app\v1\SOCLexchange\components\returns\PurchaseReturnsTable.tsx
"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { MoreHorizontal, Search, Loader2, PlusCircle, CheckCircle, XCircle, Clock, ArrowLeftRight } from "lucide-react";
import { useDebounce } from "use-debounce";

// Server Actions & Types
import { getSaleReturns, deleteSaleReturn, approveSaleReturn, rejectSaleReturn } from "@/app/(protected)/v1/SOCLexchange/actions/PRactions";
import { SaleReturn, SaleReturnStatus, RefundMethod } from "@/app/(protected)/v1/SOCLexchange/types/PRtype";

// UI Components & Utils
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationNext, PaginationEllipsis } from "@/components/ui/pagination";
import ReturnStatusBadge from "./ReturnStatusBadge";
import { formatCurrency, formatDateTime } from "@/lib/utils/utils";
import { Badge } from "@/components/ui/badge";

interface SaleReturnsTableProps {
  showFilters?: boolean;
  onReturnUpdate?: () => void;
}

export default function SaleReturnsTable({ showFilters = true, onReturnUpdate }: SaleReturnsTableProps) {
  const [returns, setReturns] = useState<SaleReturn[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState<SaleReturnStatus | 'all'>('all');
  const [refundMethodFilter, setRefundMethodFilter] = useState<RefundMethod | 'all'>('all');
  const pageSize = 10;

  const fetchSaleReturns = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getSaleReturns(
        currentPage, 
        pageSize, 
        debouncedSearchTerm,
        statusFilter !== 'all' ? statusFilter : 'all',
        refundMethodFilter !== 'all' ? refundMethodFilter : 'all'
      );
      setReturns(response.results || []);
      setTotalPages(Math.ceil(response.count / pageSize));
    } catch (err: any) {
      setError(err.message || "Failed to load Sale Returns.");
      toast.error("Failed to load data", { description: err.message });
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearchTerm, statusFilter, refundMethodFilter]);

  useEffect(() => {
    fetchSaleReturns();
  }, [fetchSaleReturns]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchTerm, statusFilter, refundMethodFilter]);

  const handleDelete = useCallback(async (id: number) => {
    if (!confirm(`Are you sure you want to delete Sale Return #${id}? This action cannot be undone.`)) return;
    try {
      await deleteSaleReturn(id);
      toast.success(`Sale Return #${id} deleted successfully.`);
      fetchSaleReturns();
      onReturnUpdate?.();
    } catch (err: any) {
      toast.error(`Failed to delete Sale Return #${id}.`, { description: err.message });
    }
  }, [fetchSaleReturns, onReturnUpdate]);

  const handleApprove = useCallback(async (id: number) => {
    try {
      await approveSaleReturn(id);
      toast.success(`Sale Return #${id} approved successfully.`);
      fetchSaleReturns();
      onReturnUpdate?.();
    } catch (err: any) {
      toast.error(`Failed to approve Sale Return #${id}.`, { description: err.message });
    }
  }, [fetchSaleReturns, onReturnUpdate]);

  const handleReject = useCallback(async (id: number) => {
    const reason = prompt('Please enter rejection reason:');
    if (!reason) return;
    
    try {
      await rejectSaleReturn(id, { rejection_reason: reason });
      toast.success(`Sale Return #${id} rejected.`);
      fetchSaleReturns();
      onReturnUpdate?.();
    } catch (err: any) {
      toast.error(`Failed to reject Sale Return #${id}.`, { description: err.message });
    }
  }, [fetchSaleReturns, onReturnUpdate]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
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
      total: returns.length,
      pendingApproval: returns.filter(r => r.status === 'pending_approval').length,
      approved: returns.filter(r => r.status === 'approved').length,
      processed: returns.filter(r => r.status === 'processed').length,
      rejected: returns.filter(r => r.status === 'rejected').length,
      canProcessRefund: returns.filter(r => r.can_process_refund).length,
    };
  }, [returns]);

  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div className="flex-1">
          <CardTitle>Customer Returns</CardTitle>
          <CardDescription>
            Manage customer return requests with approval workflow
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
        <Button asChild>
          <Link href="/v1/returnorexchange/returns/create">
            <PlusCircle className="mr-2 h-4 w-4" />
            Create Return
          </Link>
        </Button>
      </CardHeader>

      {/* Filters */}
      {showFilters && (
        <CardContent className="border-b">
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Status:</span>
              <select 
                className="border rounded px-2 py-1 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as SaleReturnStatus | 'all')}
              >
                <option value="all">All Statuses</option>
                <option value="pending_approval">Pending Approval</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="processed">Processed</option>
              </select>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Refund Method:</span>
              <select 
                className="border rounded px-2 py-1 text-sm"
                value={refundMethodFilter}
                onChange={(e) => setRefundMethodFilter(e.target.value as RefundMethod | 'all')}
              >
                <option value="all">All Methods</option>
                <option value="original">Original Method</option>
                <option value="cash">Cash</option>
                <option value="credit">Credit</option>
                <option value="adjust_due">Adjust Due</option>
              </select>
            </div>
          </div>
        </CardContent>
      )}

      <CardContent>
        {/* Summary Stats */}
        {returns.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-4 text-sm">
            <Badge variant="outline">Total: {stats.total}</Badge>
            {stats.pendingApproval > 0 && (
              <Badge variant="secondary" className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Pending Approval: {stats.pendingApproval}
              </Badge>
            )}
            {stats.approved > 0 && (
              <Badge variant="outline" className="flex items-center gap-1">
                <CheckCircle className="h-3 w-3" />
                Approved: {stats.approved}
              </Badge>
            )}
            {stats.processed > 0 && (
              <Badge variant="default" className="flex items-center gap-1">
                <CheckCircle className="h-3 w-3" />
                Processed: {stats.processed}
              </Badge>
            )}
            {stats.canProcessRefund > 0 && (
              <Badge variant="destructive" className="flex items-center gap-1">
                <ArrowLeftRight className="h-3 w-3" />
                Ready for Refund: {stats.canProcessRefund}
              </Badge>
            )}
          </div>
        )}

        {isLoading && returns.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="mt-2 text-muted-foreground">Loading returns...</p>
          </div>
        ) : error ? (
          <div className="text-center h-64 flex flex-col justify-center items-center">
            <CardTitle className="text-destructive">An Error Occurred</CardTitle>
            <CardDescription className="text-destructive/80 mt-2">{error}</CardDescription>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Return ID</TableHead>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Return Value</TableHead>
                  <TableHead>Return Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {returns.length > 0 ? (
                  returns.map((sr) => (
                    <TableRow key={sr.id}>
                      <TableCell className="font-medium">
                        <Link 
                          href={`/v1/returnorexchange/returns/${sr.id}`} 
                          className="hover:underline text-blue-600 dark:text-blue-400 font-semibold"
                        >
                          #{sr.id}
                        </Link>
                      </TableCell>
                      <TableCell>{sr.invoice_number}</TableCell>
                      <TableCell className="font-medium">{sr.customer_name}</TableCell>
                      <TableCell>{sr.product_name}</TableCell>
                      <TableCell className="font-semibold">
                        {formatCurrency(parseFloat(sr.total_returned_value))}
                      </TableCell>
                      <TableCell>{formatDateTime(sr.return_date)}</TableCell>
                      <TableCell>
                        <ReturnStatusBadge 
                          status={sr.status} 
                          refundMethod={sr.refund_method}
                          showRefundMethod={sr.status === 'processed' || sr.status === 'approved'}
                        />
                        {sr.rejection_reason && (
                          <div className="text-xs text-red-600 mt-1 max-w-[200px] truncate" title={sr.rejection_reason}>
                            {sr.rejection_reason}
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
                              <Link href={`/v1/returnorexchange/returns/${sr.id}`}>
                                View Details
                              </Link>
                            </DropdownMenuItem>
                            
                            {/* Create Exchange Action for processed returns */}
                            {sr.status === 'processed' && (
                              <DropdownMenuItem asChild>
                                <Link href={`/v1/returnorexchange/exchanges/create?returnId=${sr.id}`}>
                                  <ArrowLeftRight className="h-4 w-4 mr-2" />
                                  Create Exchange
                                </Link>
                              </DropdownMenuItem>
                            )}
                            
                            {/* Approval Workflow Actions */}
                            {sr.status === 'pending_approval' && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  onClick={() => handleApprove(sr.id)}
                                  className="text-green-600"
                                >
                                  <CheckCircle className="h-4 w-4 mr-2" />
                                  Approve Return
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => handleReject(sr.id)}
                                  className="text-red-600"
                                >
                                  <XCircle className="h-4 w-4 mr-2" />
                                  Reject Return
                                </DropdownMenuItem>
                              </>
                            )}

                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              className="text-destructive focus:text-destructive" 
                              onClick={() => handleDelete(sr.id)}
                            >
                              Delete Return
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <Search className="h-8 w-8 text-muted-foreground" />
                        <p className="text-muted-foreground">No returns found</p>
                        <p className="text-sm text-muted-foreground">
                          {searchTerm || statusFilter !== 'all' || refundMethodFilter !== 'all' 
                            ? "Try adjusting your search terms or filters" 
                            : "Start by creating a return"
                          }
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {/* Pagination */}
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