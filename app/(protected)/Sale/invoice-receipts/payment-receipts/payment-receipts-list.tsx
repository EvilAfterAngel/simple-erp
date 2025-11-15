// C:\Users\ivo_i\Desktop\ERP\frontend\erp\app\(protected)\Sale\invoice-receipts\payment-receipts\payment-receipts-list.tsx

"use client";

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowUpDown, Search, ArrowLeft, Eye, FileText, Calendar, User, CreditCard, Loader2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardFooter, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { useRouter } from 'next/navigation';
import { useDebounce } from 'use-debounce';
import { toast, Toaster } from "sonner";

import { formatCurrency, formatDateTime } from '@/lib/utils/utils';


import { getPaymentReceipts } from './actions/paymentreceiptsactions';
import { PaymentReceipt, PaymentReceiptListQueryParams } from './types/paymentreceiptstypes';
import { MinimalCustomer } from '../../invoice/types/invoiceType';


const ITEMS_PER_PAGE = 10;

export default function PaymentReceiptsList() { // Renamed to PaymentReceiptsList for clarity
  const router = useRouter();
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('-issued_at');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery] = useDebounce(searchQuery, 500);
  const [refetchTrigger, setRefetchTrigger] = useState(0);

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
    // Reset to page 1 when search query changes
    if (currentPage !== 1 && debouncedSearchQuery !== searchQuery) {
      setCurrentPage(1);
    }
  }, [debouncedSearchQuery]);

  useEffect(() => {
    fetchReceipts(currentPage, ordering, debouncedSearchQuery);
  }, [currentPage, ordering, debouncedSearchQuery, refetchTrigger, fetchReceipts]);

  const triggerRefetch = () => setRefetchTrigger(prev => prev + 1);

  const toggleSort = (field: 'issued_at' | 'amount') => {
    const newOrdering = ordering === field ? `-${field}` : field;
    setOrdering(newOrdering);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value);
  
  const handlePreviousPage = () => { 
    if (currentPage > 1) setCurrentPage(p => p - 1); 
  };
  
  const handleNextPage = () => { 
    if (currentPage < totalPages) setCurrentPage(p => p + 1); 
  };
  
  const handlePageClick = (page: number) => setCurrentPage(page);

  const handleReceiptClick = (id: number) => {
    router.push(`/Sale/invoice-receipts/payment-receipts/${id}`);
  };

  const getCustomerName = (customerData: string | MinimalCustomer) => {
    const customerString = typeof customerData === 'string' ? customerData : customerData.customer_name;
    return customerString.split(' (Balance:')[0];
  };

  const getPaymentTypeBadge = (paymentType: string) => {
    const typeColors: { [key: string]: string } = {
      'cash': 'default',
      'card': 'secondary',
      'bank_transfer': 'outline',
      'cheque': 'destructive',
    };
    
    // Ensure the `paymentType` is properly lowercased and matched to keys
    const lowercasedType = paymentType.toLowerCase().replace(/ /g, '_'); // e.g., "Bank Transfer" -> "bank_transfer"
    
    return (
      <Badge variant={typeColors[lowercasedType] as any || 'outline'} className="capitalize">
        {paymentType.replace('_', ' ')}
      </Badge>
    );
  };

  const generatePageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);
      
      if (currentPage <= 2) end = Math.min(totalPages - 1, 4);
      if (currentPage >= totalPages - 1) start = Math.max(2, totalPages - 3);
      
      if (start > 2) pages.push('...');
      for (let i = start; i <= end; i++) pages.push(i);
      if (end < totalPages - 1) pages.push('...');
      if (totalPages > 1) pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 space-y-6">
      <Toaster />
      
      <div className="flex items-center justify-start">
        <Button variant="outline" size="sm" asChild className="mb-4">
          <Link href="/Sale/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
          </Link>
        </Button>
      </div>

      {/* Main Title */}
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-3xl font-bold">Payment Receipts ({totalCount})</h1>
      </div>

      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by receipt #, invoice #, customer..." 
              value={searchQuery} 
              onChange={handleSearchChange} 
              className="pl-8" 
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="rounded-md border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SL#</TableHead>
                  <TableHead>Receipt Details</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="text-right">
                    <Button 
                      variant="ghost" 
                      onClick={() => toggleSort('amount')} 
                      className="px-1 justify-end w-full hover:bg-transparent"
                    >
                      Amount
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead>Payment Type</TableHead>
                  <TableHead>
                    <Button 
                      variant="ghost" 
                      onClick={() => toggleSort('issued_at')} 
                      className="px-1 hover:bg-transparent"
                    >
                      Issued At
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center">
                      <div className="flex justify-center items-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      </div>
                    </TableCell>
                  </TableRow>
                )}
                
                {!loading && receipts.map((receipt, index) => {
                  const serialNumber = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                  return (
                    <TableRow key={receipt.id} className="hover:bg-muted/50">
                      <TableCell>
                        <span className="font-mono text-muted-foreground">{serialNumber}</span>
                      </TableCell>
                      
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <div className="font-semibold">{receipt.receipt_number}</div>
                            <div className="text-sm text-muted-foreground">
                              Invoice: {receipt.invoice_number}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span>{getCustomerName(receipt.customer)}</span>
                        </div>
                      </TableCell>
                      
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(receipt.amount)}
                      </TableCell>
                      
                      <TableCell>
                        {getPaymentTypeBadge(receipt.payment_type_name)}
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{formatDateTime(receipt.issued_at)}</span>
                        </div>
                      </TableCell>
                      
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleReceiptClick(receipt.id)}
                            className="h-8 w-8 p-0"
                          >
                            <Eye className="h-4 w-4" />
                            <span className="sr-only">View details</span>
                          </Button>
                          
                          {/* --- RECEIPTACTIONS COMPONENT HERE --- */}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                
                {!loading && receipts.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center p-8">
                      <div className="flex flex-col items-center gap-2">
                        <FileText className="h-12 w-12 text-muted-foreground/50" />
                        <h3 className="text-lg font-semibold">No Receipts Found</h3>
                        <p className="text-sm text-muted-foreground">
                          {searchQuery ? "No results for your current search." : "There are no payment receipts yet."}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        
        {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between border-t py-4">
            <div className="text-xs text-muted-foreground">
              Showing <strong>{totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> receipts
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious 
                    href="#" 
                    onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} 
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