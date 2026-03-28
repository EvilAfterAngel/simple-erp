// app\(protected)\Inventory\StockTransfer\StockTransferlist.tsx
"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, Search, ShieldX } from "lucide-react";
import { StockTransfer, PaginatedResponse } from "@/app/(protected)/Inventory/stock/types/stock";
import { useEffect, useState, useCallback, useMemo } from "react";
import { getStockTransfers } from "@/app/(protected)/Inventory/stock/actions/stock";
import { Skeleton } from "@/components/ui/skeleton";
import { useRouter, useSearchParams } from 'next/navigation';
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationNext, PaginationLink } from "@/components/ui/pagination";
import React from "react";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

interface StockTransferListProps {
  openForm: () => void;
  canCreate: boolean; // Add this prop
}

const ITEMS_PER_PAGE = 10;

export default function StockTransferList({ openForm, canCreate }: StockTransferListProps) {
  const { can, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [stockTransfers, setStockTransfers] = useState<StockTransfer[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [totalPages, setTotalPages] = useState(1);
  const [pagination, setPagination] = useState({
    count: 0,
    next: null as string | null,
    previous: null as string | null,
  });

  const currentPage = useMemo(() => Number(searchParams.get('page')) || 1, [searchParams]);

  // Permission check
  const canView = can('view');

  const fetchStockTransfers = useCallback(async (page: number = 1, search: string = '') => {
    if (!canView) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('page_size', String(ITEMS_PER_PAGE));
      if (search) params.set('search', search);
      if (page && page > 1) params.set('page', page.toString());

      const data: PaginatedResponse<StockTransfer> = await getStockTransfers(params);
      setStockTransfers(data.results);
      setPagination({
        count: data.count,
        next: data.next,
        previous: data.previous,
      });
      setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
    } catch (e: any) {
      console.error("Error fetching stock transfers:", e);
      setError(e.message || "Failed to load stock transfers.");
    } finally {
      setIsLoading(false);
    }
  }, [canView]);

  useEffect(() => {
    if (!authLoading && canView) {
      const currentSearchTerm = searchParams.get('search') || '';
      setSearchTerm(currentSearchTerm);
      fetchStockTransfers(currentPage, currentSearchTerm);
    }
  }, [currentPage, searchParams, fetchStockTransfers, canView, authLoading]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newSearchParams = new URLSearchParams(searchParams.toString());
    if (searchTerm) {
      newSearchParams.set('search', searchTerm);
    } else {
      newSearchParams.delete('search');
    }
    newSearchParams.delete('page');
    router.push(`?${newSearchParams.toString()}`);
  };

  const handlePageClick = (page: number) => {
    const currentParams = new URLSearchParams(searchParams.toString());
    currentParams.set('page', String(page));
    router.push(`?${currentParams.toString()}`);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      handlePageClick(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      handlePageClick(currentPage + 1);
    }
  };

  const generatePageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);
      if (currentPage <= 2) end = 4;
      if (currentPage >= totalPages - 1) start = totalPages - 3;
      if (start > 2) pages.push('...');
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      if (end < totalPages - 1) pages.push('...');
      if (totalPages > 1) pages.push(totalPages);
    }
    return pages;
  };

  // Loading state
  if (authLoading) {
    return (
      <Card className="border rounded-lg overflow-hidden">
        <CardHeader className="bg-muted/50">
          <CardTitle className="text-lg font-semibold">
            <Skeleton className="h-6 w-1/2" />
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Access denied for view
  if (!canView) {
    return (
      <Card className="border rounded-lg overflow-hidden">
        <CardHeader className="bg-muted/50">
          <CardTitle className="text-lg font-semibold">Stock Transfers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="py-16 text-center">
            <div className="flex flex-col items-center gap-4">
              <ShieldX className="h-12 w-12 text-red-600" />
              <p className="text-red-600">You do not have permission to view stock transfers.</p>
              <Link href="/Inventory/dashboard">
                <Button variant="outline">Go to Inventory Dashboard</Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading && stockTransfers.length === 0) {
    return (
      <Card className="border rounded-lg overflow-hidden">
        <CardHeader className="bg-muted/50">
          <CardTitle className="text-lg font-semibold">
            <Skeleton className="h-6 w-1/2" />
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border rounded-lg overflow-hidden">
        <CardHeader className="bg-muted/50">
          <CardTitle className="text-lg font-semibold">
            Stock Transfers (Error)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="py-8 text-center text-red-500">{error}</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border rounded-lg overflow-hidden">
      <CardHeader className="bg-muted/50">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <CardTitle className="text-lg font-semibold">
            Stock Transfers ({pagination.count})
          </CardTitle>
          <div className="flex flex-col sm:flex-row gap-2">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search transfers..."
                className="pl-9 w-full sm:w-[300px]"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <button type="submit" className="sr-only">Search</button>
            </form>
            {/* Create button - only show if user has create permission */}
            {canCreate && (
              <Button
                className="whitespace-nowrap"
                onClick={openForm}
              >
                <Plus className="mr-2 h-4 w-4" />
                Create Transfer
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {stockTransfers.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            {searchParams.get('search')
              ? "No matching stock transfers found"
              : "No stock transfers have been recorded yet"}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">ID</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>From Warehouse</TableHead>
                  <TableHead>To Warehouse</TableHead>
                  <TableHead>Transfer Date</TableHead>
                  <TableHead>Transfer By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stockTransfers.map((transfer) => (
                  <React.Fragment key={transfer.id}>
                    {/* First item row with transfer details */}
                    <TableRow className="border-b-0">
                      <TableCell className="font-medium align-top" rowSpan={transfer.items.length}>
                        #{transfer.id}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{transfer.items[0]?.product.product_name}</div>
                        {transfer.items.length > 1 && (
                          <span className="text-xs text-muted-foreground">
                            +{transfer.items.length - 1} more items
                          </span>
                        )}
                      </TableCell>
                      <TableCell>{transfer.items[0]?.product.product_sku || '-'}</TableCell>
                      <TableCell>{transfer.items[0]?.quantity}</TableCell>
                      <TableCell className="align-top" rowSpan={transfer.items.length}>
                        <div className="font-medium">{transfer.from_warehouse.warehouse_name}</div>
                      </TableCell>
                      <TableCell className="align-top" rowSpan={transfer.items.length}>
                        <div className="font-medium">{transfer.to_warehouse.warehouse_name}</div>
                      </TableCell>
                      <TableCell className="align-top" rowSpan={transfer.items.length}>
                        {new Date(transfer.transfer_date).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="align-top" rowSpan={transfer.items.length}>
                        {transfer.created_by_email}
                      </TableCell>
                    </TableRow>

                    {/* Additional items if any */}
                    {transfer.items.slice(1).map((item, index) => (
                      <TableRow key={`${transfer.id}-${index}`}>
                        <TableCell>{item.product.product_name}</TableCell>
                        <TableCell>{item.product.product_sku || '-'}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                      </TableRow>
                    ))}
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      {totalPages > 1 && (
        <CardFooter className="flex items-center justify-between border-t py-4">
          <div className="text-xs text-muted-foreground">
            Showing{" "}
            <strong>
              {(currentPage - 1) * ITEMS_PER_PAGE + 1}-
              {Math.min(currentPage * ITEMS_PER_PAGE, pagination.count)}
            </strong>{" "}
            of <strong>{pagination.count}</strong> transfers
          </div>
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => { e.preventDefault(); handlePrevPage(); }}
                  aria-disabled={currentPage === 1}
                  className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                />
              </PaginationItem>
              {generatePageNumbers().map((page, index) => (
                <PaginationItem key={index}>
                  {page === '...' ? (
                    <span className="px-4 py-2">...</span>
                  ) : (
                    <PaginationLink
                      href="#"
                      isActive={currentPage === page}
                      onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}
                    >
                      {page}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => { e.preventDefault(); handleNextPage(); }}
                  aria-disabled={currentPage === totalPages}
                  className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </CardFooter>
      )}
    </Card>
  );
}