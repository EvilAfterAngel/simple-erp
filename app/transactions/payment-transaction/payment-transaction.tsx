'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationNext } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { Banknote, Eye } from "lucide-react";
import { Transaction } from '@/app/transactions/payment-transaction/types/payment-transaction-types';
import { getTransactions } from '@/app/transactions/payment-transaction/actions/payment-transaction-actions';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';

const getTransactionTypeVariant = (type: Transaction['transaction_type']): "default" | "secondary" | "destructive" | "outline" => {
  switch (type) {
    case 'sale':
    case 'income':
      return 'default'; // Or a green-like color
    case 'expense':
    case 'refund':
    case 'supplier_payment':
      return 'destructive';
    default:
      return 'secondary';
  }
};

export default function TransactionList() {
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const itemsPerPage = 10;
  const startSerialNumber = (currentPage - 1) * itemsPerPage + 1;

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: currentPage.toString(),
          page_size: itemsPerPage.toString()
        });
        const response = await getTransactions(params);
        setTransactions(response.results);
        setTotalCount(response.count);
        setTotalPages(Math.ceil(response.count / itemsPerPage));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch transactions');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, [currentPage]);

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

  if (isLoading) return <div>Loading transactions...</div>;
  if (error) return <div className="text-red-600">Error: {error}</div>;

  return (
    <div className="p-4 md:p-8">
      <Card className="max-w-7xl mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl font-bold flex items-center gap-2">
            <Banknote className="h-6 w-6" />
            <span>Financial Transactions ({totalCount})</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">SL#</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">Loading...</TableCell>
                </TableRow>
              ) : transactions.length > 0 ? (
                transactions.map((tx, index) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-medium">{startSerialNumber + index}</TableCell>
                    <TableCell>{formatDateTime(tx.date)}</TableCell>
                    <TableCell>
                      <Badge variant={getTransactionTypeVariant(tx.transaction_type)} className="capitalize">
                        {tx.transaction_type.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="capitalize">
                      {tx.content_type_model ? `${tx.content_type_model.replace(/([A-Z])/g, ' $1').trim()}` : 'Manual Entry'}
                    </TableCell>
                    <TableCell className={`text-right font-medium ${['sale', 'income', 'bank_credit'].includes(tx.transaction_type) ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(tx.amount)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/transactions/payment-transaction/${tx.id}`} className="text-blue-600 hover:text-blue-800 flex items-center justify-end gap-1">
                        <Eye className="h-4 w-4" /> View
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={6} className="text-center py-8">No transactions found.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        {totalPages > 1 && (
            <CardFooter className="flex items-center justify-between border-t py-4">
              <div className="text-xs text-muted-foreground">
                Showing <strong>{Math.min(startSerialNumber, totalCount)}-{Math.min(currentPage * itemsPerPage, totalCount)}</strong> of <strong>{totalCount}</strong> transactions
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} aria-disabled={currentPage === 1} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} />
                  </PaginationItem>
                  {generatePageNumbers().map((page, index) => (
                    <PaginationItem key={index}>
                      {page === '...' ? (
                        <span className="px-4 py-2">...</span>
                      ) : (
                        <PaginationLink href="#" isActive={currentPage === page} onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}>{page}</PaginationLink>
                      )}
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext href="#" onClick={(e) => { e.preventDefault(); handleNextPage(); }} aria-disabled={currentPage === totalPages} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </CardFooter>
        )}
      </Card>
    </div>
  );
}