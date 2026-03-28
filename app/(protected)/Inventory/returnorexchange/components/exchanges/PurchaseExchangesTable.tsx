// app\(protected)\Inventory\returnorexchange\components\exchanges\PurchaseExchangesTable.tsx
"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { MoreHorizontal, Search, Loader2, PlusCircle, ShieldX } from "lucide-react";
import { useDebounce } from "use-debounce";

// Server Actions & Types
import { getPurchaseExchanges, deletePurchaseExchange } from "../../actions/PRactions";
import { PurchaseExchange } from "../../types/PRtype";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationNext, PaginationEllipsis } from "@/components/ui/pagination";
import { useAuth } from "@/context/AuthContext";
import { Can } from "@/components/Can";

const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const getStatusBadgeVariant = (exchanged: boolean): "default" | "secondary" => {
  return exchanged ? "default" : "secondary";
};

export default function PurchaseExchangesTable() {
  const { can, loading: authLoading } = useAuth();
  const [exchanges, setExchanges] = useState<PurchaseExchange[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for search and pagination
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 10;

  // Permission checks
  const canView = can('view');
  const canDelete = can('delete');
  const canCreate = can('add');

  const fetchPurchaseExchanges = useCallback(async () => {
    if (!canView) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await getPurchaseExchanges(currentPage, pageSize, debouncedSearchTerm);
      setExchanges(response.results || []);
      setTotalCount(response.count);
      setTotalPages(Math.ceil(response.count / pageSize));
    } catch (err: any) {
      setError(err.message || "Failed to load Purchase Exchanges.");
      toast.error("Failed to load data", { description: err.message });
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearchTerm, canView]);

  useEffect(() => {
    if (!authLoading) {
      fetchPurchaseExchanges();
    }
  }, [fetchPurchaseExchanges, authLoading]);

  // Reset to page 1 whenever the search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchTerm]);

  const handleDelete = useCallback(async (id: number) => {
    if (!canDelete) {
      toast.error("You don't have permission to delete purchase exchanges.");
      return;
    }

    if (!confirm(`Are you sure you want to delete Purchase Exchange #${id}? This action cannot be undone.`)) return;
    try {
      await deletePurchaseExchange(id);
      toast.success(`Purchase Exchange #${id} deleted successfully.`);
      fetchPurchaseExchanges();
    } catch (err: any) {
      toast.error(`Failed to delete Purchase Exchange #${id}.`, { description: err.message });
    }
  }, [fetchPurchaseExchanges, canDelete]);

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
            <p className="text-muted-foreground">You do not have permission to view purchase exchanges.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div className="flex-1">
          <CardTitle>Exchange Records</CardTitle>
          <CardDescription>
            A log of all items exchanged with suppliers after a return claim was approved.
          </CardDescription>
        </div>
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by Return PO# or New Item..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        {/* Create Exchange button - requires 'add' permission */}
        {canCreate && (
          <Button asChild>
            <Link href="/Inventory/returnorexchange/exchanges/create">
              <PlusCircle className="mr-2 h-4 w-4" />
              Create Exchange
            </Link>
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {isLoading && exchanges.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="mt-2 text-muted-foreground">Loading exchanges...</p>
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
                  <TableHead>Exchange ID</TableHead>
                  <TableHead>Return ID</TableHead>
                  <TableHead>New Item (PO Detail ID)</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Exchange Date</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exchanges.length > 0 ? (
                  exchanges.map((exchange) => (
                    <TableRow key={exchange.id}>
                      <TableCell className="font-medium">
                        <Link href={`/Inventory/returnorexchange/exchanges/${exchange.id}`} className="hover:underline text-blue-600 dark:text-blue-400">
                          #{exchange.id}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Link href={`/Inventory/returnorexchange/returns/${exchange.returned_item_return}`} className="hover:underline">
                          Return #{exchange.returned_item_return}
                        </Link>
                      </TableCell>
                      <TableCell>PO Detail #{exchange.new_purchased_item}</TableCell>
                      <TableCell>{exchange.branch_name || 'N/A'}</TableCell>
                      <TableCell>{exchange.supplier_name || 'N/A'}</TableCell>
                      <TableCell>{formatDate(exchange.created_at)}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={getStatusBadgeVariant(exchange.exchanged)}>
                          {exchange.exchanged ? "Completed" : "Processing"}
                        </Badge>
                      </TableCell>
                      <TableCell>{exchange.created_by_email || "N/A"}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>

                            {/* View Details - requires 'view' permission */}
                            <DropdownMenuItem asChild>
                              <Link href={`/Inventory/returnorexchange/exchanges/${exchange.id}`}>
                                View Details
                              </Link>
                            </DropdownMenuItem>

                            {/* Delete Exchange - requires 'delete' permission */}
                            {canDelete && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onClick={() => handleDelete(exchange.id)}
                                >
                                  Delete Exchange
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center">
                      No purchase exchanges found for the current search.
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