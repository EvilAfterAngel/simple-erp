// app\(protected)\Inventory\returnorexchange\components\returns\PurchaseReturnsTable.tsx
"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { MoreHorizontal, Search, Loader2, PlusCircle, CheckCircle, Banknote, ShieldX } from "lucide-react";
import { useDebounce } from "use-debounce";

// Server Actions & Types
import { getPurchaseReturns, deletePurchaseReturn, approvePurchaseReturn } from "../../actions/PRactions";
import { PurchaseReturn, PurchaseReturnStatus } from "../../types/PRtype";

// UI Components & Utils
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationNext, PaginationEllipsis } from "@/components/ui/pagination";
import ReturnStatusBadge from "./ReturnStatusBadge";
import { formatCurrency } from "@/lib/utils/utils";
import { useAuth } from "@/context/AuthContext";
import { Can } from "@/components/Can";
import { useRouter } from "next/navigation";


const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric' });
};

export default function PurchaseReturnsTable() {
  const { can, loading: authLoading } = useAuth();
  const [returns, setReturns] = useState<PurchaseReturn[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 10;

  const router = useRouter();

  // Permission checks
  const canView = can('view');
  const canCreate = can('add');
  const canApprove = can('approve');
  const canEdit = can('edit');
  const canDelete = can('delete');

  const fetchPurchaseReturns = useCallback(async () => {
    if (!canView) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await getPurchaseReturns(currentPage, pageSize, debouncedSearchTerm);
      setReturns(response.results || []);
      setTotalPages(Math.ceil(response.count / pageSize));
    } catch (err: any) {
      setError(err.message || "Failed to load Purchase Returns.");
      toast.error("Failed to load data", { description: err.message });
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearchTerm, canView]);

  useEffect(() => {
    if (!authLoading) {
      fetchPurchaseReturns();
    }
  }, [fetchPurchaseReturns, authLoading]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchTerm]);

  const handleDelete = useCallback(async (id: number) => {
    if (!canDelete) {
      toast.error("You don't have permission to delete purchase returns.");
      return;
    }

    if (!confirm(`Are you sure you want to delete Purchase Return Claim #${id}? This action cannot be undone.`)) return;
    try {
      await deletePurchaseReturn(id);
      toast.success(`Purchase Return Claim #${id} deleted.`);
      fetchPurchaseReturns();
    } catch (err: any) {
      toast.error(`Failed to delete Purchase Return Claim #${id}.`, { description: err.message });
    }
  }, [fetchPurchaseReturns, canDelete]);

  const handleApprove = useCallback(async (id: number) => {
    if (!canApprove) {
      toast.error("You don't have permission to approve return claims.");
      return;
    }

    if (!confirm(`This will approve the return claim and make it ready for refund processing. Continue?`)) return;
    try {
      await approvePurchaseReturn(id);
      toast.success(`Purchase Return #${id} has been approved.`, {
        description: "You can now process the refund from the supplier.",
      });
      fetchPurchaseReturns();
    } catch (err: any) {
      toast.error(`Failed to approve Purchase Return #${id}.`, { description: err.message });
    }
  }, [fetchPurchaseReturns, canApprove]);

  const handleProcessRefund = (id: number) => {
    if (!canEdit) {
      toast.error("You don't have permission to process refunds.");
      return;
    }
    router.push(`/Inventory/returnorexchange/returns/${id}/process-refund`);
  };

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

  // Loading state
  if (authLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Access denied for view
  if (!canView) {
    return (
      <Card className="shadow-sm">
        <CardContent className="p-8 text-center">
          <div className="flex flex-col items-center gap-4">
            <ShieldX className="h-12 w-12 text-red-600" />
            <h3 className="text-lg font-semibold text-red-600">Access Denied</h3>
            <p className="text-muted-foreground">You do not have permission to view purchase returns.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div className="flex-1">
          <CardTitle>Return Claims</CardTitle>
          <CardDescription>
            Manage all purchase return claims submitted to suppliers.
          </CardDescription>
        </div>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by PO# or Supplier..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        {/* Create Return button - requires 'add' permission */}
        {canCreate && (
          <Button asChild>
            <Link href="/Inventory/returnorexchange/returns/create">
              <PlusCircle className="mr-2 h-4 w-4" />
              Create Return
            </Link>
          </Button>
        )}
      </CardHeader>
      <CardContent>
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
                  <TableHead>PO Number</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Claim Value</TableHead>
                  <TableHead>Return Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {returns.length > 0 ? (
                  returns.map((pr) => (
                    <TableRow key={pr.id}>
                      <TableCell className="font-medium">
                        <Link href={`/Inventory/returnorexchange/returns/${pr.id}`} className="hover:underline text-blue-600 dark:text-blue-400">
                          #{pr.id}
                        </Link>
                      </TableCell>
                      <TableCell>{pr.order_number}</TableCell>
                      <TableCell>{pr.supplier_name}</TableCell>
                      <TableCell>
                        {formatCurrency(pr.details.reduce((sum, item) => sum + parseFloat(item.total_value), 0))}
                      </TableCell>
                      <TableCell>{formatDate(pr.created_at)}</TableCell>
                      <TableCell><ReturnStatusBadge status={pr.status} /></TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>

                            {/* View Details - requires 'view' permission */}
                            <DropdownMenuItem asChild>
                              <Link href={`/Inventory/returnorexchange/returns/${pr.id}`}>
                                View Details
                              </Link>
                            </DropdownMenuItem>

                            {/* Approve Claim - requires 'approve' permission and PENDING status */}
                            {pr.status === PurchaseReturnStatus.PENDING_CLAIM && canApprove && (
                              <DropdownMenuItem onClick={() => handleApprove(pr.id)}>
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Approve Claim
                              </DropdownMenuItem>
                            )}

                            {/* Process Refund - requires 'edit' permission and APPROVED status */}
                            {pr.status === PurchaseReturnStatus.APPROVED && canEdit && (
                              <DropdownMenuItem onClick={() => handleProcessRefund(pr.id)}>
                                <Banknote className="mr-2 h-4 w-4" />
                                Process Refund
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuSeparator />

                            {/* Delete Claim - requires 'delete' permission and not processed */}
                            {pr.status !== PurchaseReturnStatus.PROCESSED && canDelete && (
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => handleDelete(pr.id)}
                              >
                                Delete Claim
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      No purchase returns found.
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
                      className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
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
                      className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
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