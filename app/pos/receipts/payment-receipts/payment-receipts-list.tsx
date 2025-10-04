"use client";

import { useState, useEffect, useCallback } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { useRouter } from 'next/navigation';
import { useDebounce } from 'use-debounce';
import { toast } from "sonner";

// Import your actions and types
import { getPaymentReceipts } from './actions/paymentreceiptsactions';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';
import { PaymentReceipt, PaymentReceiptListQueryParams } from './types/paymentreceiptstypes';
import { MinimalCustomer } from '../../invoice/types/invoiceType';

const ITEMS_PER_PAGE = 10; // Define items per page

export default function PaymentReceipts() {
  const router = useRouter();
  
  // --- REFACTORED STATE MANAGEMENT ---
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  
  // --- NEW STATE FOR PAGINATION, SEARCH, AND SORTING ---
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('-issued_at'); // Default sort
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

  // --- REFACTORED DATA FETCHING FUNCTION ---
  const fetchReceipts = useCallback(async (page: number, order: string, search: string) => {
    setLoading(true);
    try {
      const queryParams: PaymentReceiptListQueryParams = {
        page: page,
        page_size: ITEMS_PER_PAGE,
      };

      if (order) queryParams.ordering = order as any; // Cast to match type
      if (search) queryParams.search = search;

      const { results, count } = await getPaymentReceipts(queryParams);
      
      setReceipts(results);
      setTotalCount(count);
      setTotalPages(Math.ceil(count / ITEMS_PER_PAGE));
    } catch (err) {
      toast.error('Failed to fetch payment receipts');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  // --- NEW useEffect HOOKS FOR SERVER-SIDE OPERATIONS ---
  useEffect(() => {
    fetchReceipts(currentPage, ordering, debouncedSearchTerm);
  }, [currentPage, ordering, debouncedSearchTerm, fetchReceipts]);

  // Reset to page 1 when search or sort changes
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [debouncedSearchTerm, ordering]);

  // --- NEW HELPER FUNCTIONS ---
  const toggleSort = (field: 'issued_at' | 'amount') => {
    const newOrdering = ordering === field ? `-${field}` : field;
    setOrdering(newOrdering);
  };

  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    return pages;
  };
  
  // --- REMOVED client-side filtering and sorting logic ---

  const handleReceiptClick = (id: number) => {
    router.push(`/pos/receipts/payment-receipts/${id}`);
  };

const getCustomerName = (customerData: string | MinimalCustomer) => {
  const customerString = typeof customerData === 'string' ? customerData : customerData.customer_name; // Assuming 'customer_name' is a field on MinimalCustomer
  return customerString.split(' (Balance:')[0];
};

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Payment Receipts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <Input
                placeholder="Search by receipt #, invoice #, customer..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            {/* Note: The payment type filter was removed as it was client-side.
                To re-add it, you would need to implement filtering on the backend. */}
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Receipt #</TableHead>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>
                     <Button variant="ghost" onClick={() => toggleSort('amount')} className="px-1">
                        Amount
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                     </Button>
                  </TableHead>
                  <TableHead>Payment Type</TableHead>
                  <TableHead>
                    <Button variant="ghost" onClick={() => toggleSort('issued_at')} className="px-1">
                      Issued At
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: ITEMS_PER_PAGE }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell colSpan={6}><Skeleton className="h-5 w-full" /></TableCell>
                    </TableRow>
                  ))
                ) : receipts.length > 0 ? (
                  receipts.map((receipt) => (
                    <TableRow key={receipt.id} className="hover:bg-muted/50 cursor-pointer" onClick={() => handleReceiptClick(receipt.id)}>
                      <TableCell className="font-medium text-primary hover:underline">
                        {receipt.receipt_number}
                      </TableCell>
                      <TableCell>{receipt.invoice_number}</TableCell>
                      <TableCell>{getCustomerName(receipt.customer)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(receipt.amount,)}</TableCell>
                      <TableCell>{receipt.payment_type_name}</TableCell>
                      <TableCell>{formatDateTime(receipt.issued_at)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      No receipts found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>

        {/* --- NEW PAGINATION UI --- */}
        {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between border-t py-4">
            <div className="text-xs text-muted-foreground">
              Showing{" "}
              <strong>
                {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-
                {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}
              </strong>{" "}
              of <strong>{totalCount}</strong> receipts
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => { e.preventDefault(); if (currentPage > 1) setCurrentPage(currentPage - 1); }}
                    aria-disabled={currentPage === 1}
                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
                {getPageNumbers().map((pageNum) => (
                  <PaginationItem key={pageNum}>
                    <PaginationLink
                      href="#"
                      isActive={currentPage === pageNum}
                      onClick={(e) => { e.preventDefault(); setCurrentPage(pageNum); }}
                    >
                      {pageNum}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => { e.preventDefault(); if (currentPage < totalPages) setCurrentPage(currentPage + 1); }}
                    aria-disabled={currentPage === totalPages}
                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}