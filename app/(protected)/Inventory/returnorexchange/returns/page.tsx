// app/(protected)/Inventory/returnorexchange/returns/page.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { PlusCircle, Search, Loader2, MoreHorizontal } from "lucide-react";
import { PurchaseReturn, PurchaseReturnStatus } from "../types/PRtype";
import { deletePurchaseReturn, getPurchaseReturns } from "../actions/PRactions";
import { useDebounce } from "use-debounce";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { formatDateTime } from "@/lib/utils/utils";

// FIXED: Added 'outline' to the return type and added PROCESSED case
const getStatusBadgeVariant = (status: PurchaseReturnStatus): "default" | "secondary" | "destructive" | "outline" => {
  switch (status) {
    case PurchaseReturnStatus.APPROVED:
      return "default";
    case PurchaseReturnStatus.PENDING_CLAIM:
      return "secondary";
    case PurchaseReturnStatus.REJECTED:
      return "destructive";
    case PurchaseReturnStatus.PROCESSED:
      return "outline"; // Added processed status with outline variant
    default:
      return "secondary";
  }
};

export default function PurchaseReturnsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [data, setData] = useState<{ results: PurchaseReturn[], count: number }>({ results: [], count: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const searchTerm = searchParams.get('search') || '';
  const statusFilter = (searchParams.get('status') || 'all') as PurchaseReturnStatus | 'all';
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);
  const currentPage = Number(searchParams.get('page')) || 1;
  const pageSize = Number(searchParams.get('page_size')) || 10;
  const totalPages = Math.ceil(data.count / pageSize);

  const createQueryString = useCallback((params: Record<string, string | number | null>) => {
    const newSearchParams = new URLSearchParams(searchParams?.toString());
    for (const [key, value] of Object.entries(params)) {
      if (key === 'search' || key === 'status') {
        newSearchParams.set('page', '1');
      }
      if (value === null || value === '' || (key === 'page' && value === 1)) {
        newSearchParams.delete(key);
      } else {
        newSearchParams.set(key, String(value));
      }
    }
    return newSearchParams.toString();
  }, [searchParams]);

  const fetchReturns = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getPurchaseReturns(currentPage, pageSize, debouncedSearchTerm, statusFilter);
      setData({ results: response.results || [], count: response.count || 0 });
    } catch (err: any) {
      setError(err.message || "Failed to load Purchase Returns.");
      toast.error("Failed to load data", { description: err.message });
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, debouncedSearchTerm, statusFilter]);

  useEffect(() => {
    fetchReturns();
  }, [fetchReturns]);

  const handleDelete = useCallback(async (id: number) => {
    if (!confirm(`Are you sure you want to delete Purchase Return #${id}? This cannot be undone.`)) return;
    try {
      await deletePurchaseReturn(id);
      toast.success(`Purchase Return #${id} has been deleted.`);
      fetchReturns();
    } catch (err: any) {
      toast.error(`Failed to delete Purchase Return #${id}.`, { description: err.message });
    }
  }, [fetchReturns]);
  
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
      if (currentPage <= 2) {
        end = 4;
      }
      if (currentPage >= totalPages - 1) {
        start = totalPages - 3;
      }
      if (start > 2) {
        pages.push('...');
      }
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      if (end < totalPages - 1) {
        pages.push('...');
      }
      if (totalPages > 1) {
        pages.push(totalPages);
      }
    }
    return pages;
  };

  const handlePageNavigation = (page: number) => {
    const newQuery = createQueryString({ page });
    router.push(`${pathname}?${newQuery}`);
  };

  return (
    <>
      <Toaster />
      <div className="flex items-center justify-end mb-4">
        <Button asChild>
          <Link href="/Inventory/returnorexchange/returns/create">
            <PlusCircle className="mr-2 h-4 w-4" />
            Create Return Claim
          </Link>
        </Button>
      </div>
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Purchase Returns</CardTitle>
          <CardDescription>Manage and track claims for items returned to suppliers.</CardDescription>
          <div className="flex items-center gap-4 mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by PO# or Supplier Name..."
                className="pl-8"
                defaultValue={searchTerm}
                onChange={(e) => {
                  const newQuery = createQueryString({ search: e.target.value });
                  router.push(`${pathname}?${newQuery}`);
                }}
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                const newQuery = createQueryString({ status: value === 'all' ? null : value });
                router.push(`${pathname}?${newQuery}`);
              }}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending_claim">Pending Claim</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                {/* FIXED: Added PROCESSED status to filter dropdown */}
                <SelectItem value="processed">Refund Processed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading && data.results.length === 0 ? (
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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Return ID</TableHead>
                  <TableHead>PO Number</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Return Date</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.results.length > 0 ? (
                  data.results.map((pr) => (
                    <TableRow key={pr.id}>
                      <TableCell className="font-medium">
                        <Link href={`/Inventory/returnorexchange/returns/${pr.id}`} className="hover:underline text-blue-600 dark:text-blue-400">
                          #{pr.id}
                        </Link>
                      </TableCell>
                      <TableCell>{pr.order_number}</TableCell>
                      <TableCell>{pr.supplier_name}</TableCell>
                      {/* FIXED: Changed from pr.return_date to pr.created_at */}
                      <TableCell>{formatDateTime(pr.created_at)}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={getStatusBadgeVariant(pr.status)} className="capitalize">
                          {pr.status.replace(/_/g, " ")}
                        </Badge>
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
                              <Link href={`/Inventory/returnorexchange/returns/${pr.id}`}>
                                View Details
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {/* FIXED: Only allow deletion of non-processed returns */}
                            {pr.status !== PurchaseReturnStatus.PROCESSED && (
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
                    <TableCell colSpan={6} className="h-24 text-center">
                      No Purchase Returns found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
        {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between border-t py-4">
            <div className="text-xs text-muted-foreground">
              Showing{" "}
              <strong>
                {data.count > 0 ? (currentPage - 1) * pageSize + 1 : 0}-{Math.min(currentPage * pageSize, data.count)}
              </strong>{" "}
              of <strong>{data.count}</strong> returns
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious 
                    href="#" 
                    onClick={(e) => { 
                      e.preventDefault(); 
                      if(currentPage > 1) handlePageNavigation(currentPage - 1); 
                    }} 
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
                        onClick={(e) => { 
                          e.preventDefault(); 
                          handlePageNavigation(page as number); 
                        }}
                      >
                        {page}
                      </PaginationLink>
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext 
                    href="#" 
                    onClick={(e) => { 
                      e.preventDefault(); 
                      if(currentPage < totalPages) handlePageNavigation(currentPage + 1); 
                    }} 
                    aria-disabled={currentPage === totalPages} 
                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} 
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </CardFooter>
        )}
      </Card>
    </>
  );
}