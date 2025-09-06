// app/transactions/payment-transaction/page.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationNext } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { Banknote, Eye } from "lucide-react";
import { Transaction } from '@/app/transactions/payment-transaction/types/payment-transaction-types';
import { getTransactions } from '@/app/transactions/payment-transaction/actions/payment-transaction-actions';
import { formatCurrency, formatDate } from '@/lib/utils/utils';

const getTransactionTypeVariant = (type: Transaction['transaction_type']): "default" | "secondary" | "destructive" => {
  switch (type) {
    case 'sale':
    case 'income':
      return 'default'; // Green
    case 'expense':
    case 'refund':
    case 'supplier_payment':
      return 'destructive'; // Red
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

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) setCurrentPage(page);
  };

  if (isLoading) return <div>Loading transactions...</div>;
  if (error) return <div className="text-red-600">Error: {error}</div>;

  return (
    <div className="p-4 md:p-8">
      <Card className="max-w-7xl mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl font-bold flex items-center gap-2">
            <Banknote className="h-6 w-6" />
            <span>Financial Transactions</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.length > 0 ? (
                transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell>{formatDate(tx.date)}</TableCell>
                    <TableCell>
                      <Badge variant={getTransactionTypeVariant(tx.transaction_type)} className="capitalize">
                        {tx.transaction_type.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="capitalize">
                      {tx.content_type_model ? `${tx.content_type_model.replace(/([A-Z])/g, ' $1')}` : 'Manual Entry'}
                    </TableCell>
                    <TableCell className={`text-right font-medium ${['sale', 'income'].includes(tx.transaction_type) ? 'text-green-600' : 'text-red-600'}`}>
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
                <TableRow><TableCell colSpan={5} className="text-center">No transactions found.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
          
          <div className="mt-6">
            <Pagination>
              <PaginationContent>
                <PaginationItem><PaginationPrevious href="#" onClick={() => handlePageChange(currentPage - 1)} /></PaginationItem>
                {[...Array(totalPages)].map((_, i) => (
                  <PaginationItem key={i}>
                    <PaginationLink href="#" onClick={() => handlePageChange(i + 1)} isActive={currentPage === i + 1}>{i + 1}</PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem><PaginationNext href="#" onClick={() => handlePageChange(currentPage + 1)} /></PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}