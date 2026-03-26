// app\(protected)\Inventory\returnorexchange\exchanges\page.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { MoreHorizontal, Search, Loader2, PlusCircle } from "lucide-react";
import { getPurchaseExchanges, deletePurchaseExchange } from "../actions/PRactions";
import { PurchaseExchange } from "../types/PRtype";
import { useDebounce } from "use-debounce";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { formatDateTime } from "@/lib/utils/utils";


const getStatusBadgeVariant = (exchanged: boolean): "default" | "secondary" => {
  return exchanged ? "default" : "secondary";
};

export default function PurchaseExchangesPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [data, setData] = useState<{ results: PurchaseExchange[], count: number }>({ results: [], count: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const searchTerm = searchParams.get('search') || '';
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);
  const currentPage = Number(searchParams.get('page')) || 1;
  const pageSize = Number(searchParams.get('page_size')) || 10;
  const totalPages = Math.ceil(data.count / pageSize);

  const createQueryString = useCallback((params: Record<string, string | number | null>) => {
    const newSearchParams = new URLSearchParams(searchParams?.toString());
    for (const [key, value] of Object.entries(params)) {
      if (key === 'search') {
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

  const fetchPurchaseExchanges = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getPurchaseExchanges(currentPage, pageSize, debouncedSearchTerm);
      setData({ results: response.results || [], count: response.count || 0 });
    } catch (err: any) {
      setError(err.message || "Failed to load Purchase Exchanges.");
      toast.error("Failed to load data", { description: err.message });
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, debouncedSearchTerm]);

  useEffect(() => {
    fetchPurchaseExchanges();
  }, [fetchPurchaseExchanges]);

  const handleDelete = useCallback(async (id: number) => {
    if (!confirm(`Are you sure you want to delete Purchase Exchange #${id}?`)) return;
    try {
      await deletePurchaseExchange(id);
      toast.success(`Purchase Exchange #${id} deleted.`);
      fetchPurchaseExchanges();
    } catch (err: any) {
      toast.error(`Failed to delete Purchase Exchange #${id}.`, { description: err.message });
    }
  }, [fetchPurchaseExchanges]);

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
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Purchase Exchanges</CardTitle>
          <CardDescription>View records of items exchanged with suppliers.</CardDescription>
          {/* ADD THIS BUTTON */}
          <div className="flex items-center justify-end mt-2">
            <Button asChild>
              <Link href="/Inventory/returnorexchange/exchanges/create">
                <PlusCircle className="mr-2 h-4 w-4" />
                Create Exchange
              </Link>
            </Button>
          </div>
          <div className="relative mt-4">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by Return PO# or New Item..."
              className="pl-8"
              defaultValue={searchTerm}
              onChange={(e) => {
                const newQuery = createQueryString({ search: e.target.value });
                router.push(`${pathname}?${newQuery}`);
              }}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading && data.results.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /><p className="mt-2 text-muted-foreground">Loading exchanges...</p></div>
          ) : error ? (
            <div className="text-center h-64 flex flex-col justify-center items-center"><CardTitle className="text-destructive">An Error Occurred</CardTitle><CardDescription className="text-destructive/80 mt-2">{error}</CardDescription></div>
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>Exchange ID</TableHead><TableHead>Return Ref.</TableHead><TableHead>New Item Ref.</TableHead><TableHead>Exchange Date</TableHead><TableHead className="text-center">Status</TableHead><TableHead>Created By</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
              <TableBody>
                {data.results.length > 0 ? (
                  data.results.map((exchange) => (
                    <TableRow key={exchange.id}>
                      <TableCell className="font-medium"><Link href={`/Inventory/returnorexchange/exchanges/${exchange.id}`} className="hover:underline text-blue-600 dark:text-blue-400">{exchange.id}</Link></TableCell>
                      <TableCell><Link href={`/Inventory/returnorexchange/returns/${exchange.returned_item_return}`} className="hover:underline text-blue-600 dark:text-blue-400">Return #{exchange.returned_item_return}</Link></TableCell>
                      <TableCell>PO Detail #{exchange.new_purchased_item}</TableCell>
                      <TableCell>{formatDateTime(exchange.created_at)}</TableCell>
                      <TableCell className="text-center"><Badge variant={getStatusBadgeVariant(exchange.exchanged)}>{exchange.exchanged ? "Completed" : "Processing"}</Badge></TableCell>
                      <TableCell>{exchange.created_by_email || "N/A"}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Actions</DropdownMenuLabel><DropdownMenuItem asChild><Link href={`/Inventory/returnorexchange/exchanges/${exchange.id}`}>View Details</Link></DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDelete(exchange.id)} >Delete Exchange</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (<TableRow><TableCell colSpan={7} className="h-24 text-center">No Purchase Exchanges found.</TableCell></TableRow>)}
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
              of <strong>{data.count}</strong> exchanges
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); if (currentPage > 1) handlePageNavigation(currentPage - 1); }} aria-disabled={currentPage === 1} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} />
                </PaginationItem>
                {generatePageNumbers().map((page, index) => (
                  <PaginationItem key={index}>
                    {page === '...' ? (
                      <span className="px-4 py-2">...</span>
                    ) : (
                      <PaginationLink href="#" isActive={currentPage === page} onClick={(e) => { e.preventDefault(); handlePageNavigation(page as number); }}>{page}</PaginationLink>
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext href="#" onClick={(e) => { e.preventDefault(); if (currentPage < totalPages) handlePageNavigation(currentPage + 1); }} aria-disabled={currentPage === totalPages} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </CardFooter>
        )}
      </Card>
    </>
  );
}