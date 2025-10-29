"use client";

import { useState, useEffect, useCallback } from 'react';
import { ArrowUpDown, Search } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { useRouter } from 'next/navigation';
import { useDebounce } from 'use-debounce';
import { toast } from "sonner";
import { getPaymentReceipts } from './actions/paymentreceiptsactions';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';
import { PaymentReceipt, PaymentReceiptListQueryParams } from './types/paymentreceiptstypes';
import { MinimalCustomer } from '../../invoice/types/invoiceType';

const ITEMS_PER_PAGE = 10;

// Skeleton for a single table row
const TableRowSkeleton = () => (
    <TableRow>
        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
        <TableCell><Skeleton className="h-5 w-32" /></TableCell>
        <TableCell><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
        <TableCell><Skeleton className="h-5 w-40" /></TableCell>
    </TableRow>
);

// Skeleton for the entire page
const PaymentReceiptsSkeleton = () => (
    <div className="container mx-auto py-8 animate-pulse">
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-64" />
            </CardHeader>
            <CardContent>
                <div className="flex flex-col md:flex-row gap-4 mb-6">
                    <div className="flex-1 relative">
                        <Skeleton className="h-10 w-full" />
                    </div>
                </div>
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead><Skeleton className="h-5 w-24" /></TableHead>
                                <TableHead><Skeleton className="h-5 w-24" /></TableHead>
                                <TableHead><Skeleton className="h-5 w-32" /></TableHead>
                                <TableHead><Skeleton className="h-5 w-20 ml-auto" /></TableHead>
                                <TableHead><Skeleton className="h-5 w-20" /></TableHead>
                                <TableHead><Skeleton className="h-5 w-40" /></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {[...Array(ITEMS_PER_PAGE)].map((_, i) => <TableRowSkeleton key={i} />)}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t py-4">
                <Skeleton className="h-5 w-48" />
                <div className="flex items-center gap-2">
                    <Skeleton className="h-9 w-20" />
                    <Skeleton className="h-9 w-9" />
                    <Skeleton className="h-9 w-9" />
                    <Skeleton className="h-9 w-20" />
                </div>
            </CardFooter>
        </Card>
    </div>
);


export default function PaymentReceipts() {
  const router = useRouter();
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('-issued_at');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

  const fetchReceipts = useCallback(async (page: number, order: string, search: string) => {
    setLoading(true);
    try {
      const queryParams: PaymentReceiptListQueryParams = {
        page: page,
        page_size: ITEMS_PER_PAGE,
      };

      if (order) queryParams.ordering = order as any;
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

  useEffect(() => {
    fetchReceipts(currentPage, ordering, debouncedSearchTerm);
  }, [currentPage, ordering, debouncedSearchTerm, fetchReceipts]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearchTerm, ordering]);

  const toggleSort = (field: 'issued_at' | 'amount') => {
    const newOrdering = ordering === field ? `-${field}` : field;
    setOrdering(newOrdering);
  };

  const generatePageNumbers = () => {
    const pages: (number | string)[] = [];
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

  const handlePreviousPage = () => {
    if (currentPage > 1) {
        setCurrentPage(prev => prev - 1);
    }
  };

  const handleNextPage = () => {
      if (currentPage < totalPages) {
          setCurrentPage(prev => prev + 1);
      }
  };

  const handlePageClick = (page: number) => {
      setCurrentPage(page);
  };
  
  const handleReceiptClick = (id: number) => {
    router.push(`/v1/receipts/payment-receipts/${id}`);
  };

  const getCustomerName = (customerData: string | MinimalCustomer) => {
    const customerString = typeof customerData === 'string' ? customerData : customerData.customer_name;
    return customerString.split(' (Balance:')[0];
  };
  
  if (loading && receipts.length === 0) {
    return <PaymentReceiptsSkeleton />;
  }

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Payment Receipts ({totalCount})</CardTitle>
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
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Receipt #</TableHead>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className='text-right'>
                     <Button variant="ghost" onClick={() => toggleSort('amount')} className="px-1 justify-end w-full">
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
                  [...Array(ITEMS_PER_PAGE)].map((_, i) => <TableRowSkeleton key={i} />)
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
                       {searchTerm ? "No receipts match your search." : "No receipts found."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        {totalPages > 1 && !loading && (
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
                    onClick={(e) => { e.preventDefault(); handlePreviousPage(); }}
                    aria-disabled={currentPage === 1}
                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
                {generatePageNumbers().map((page, index) => (
                  <PaginationItem key={index}>
                    {page === '...' ? (
                      <span className="px-4 py-2">...</span>
                    ) : (
                      <PaginationLink href="#" isActive={currentPage === page} onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}>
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
    </div>
  );
}