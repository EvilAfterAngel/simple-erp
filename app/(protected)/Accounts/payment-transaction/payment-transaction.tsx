'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationNext, PaginationLink as PaginationNumber } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { Banknote, Eye, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

// --- AUTH & ACTIONS ---
import { useAuth } from "@/context/AuthContext";
import { getTransactions } from '../payment-transaction/actions/payment-transaction-actions';
import { Transaction } from '../payment-transaction/types/payment-transaction-types';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';

const getTransactionTypeVariant = (type: Transaction['transaction_type']): "default" | "secondary" | "destructive" | "outline" => {
  const destructiveTypes = ['expense', 'refund', 'supplier_payment', 'bank_debit', 'cash_withdrawal'];
  return destructiveTypes.includes(type) ? 'destructive' : 'default';
};

export default function TransactionList() {
  const { can, loading: authLoading } = useAuth();
  
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const itemsPerPage = 10;

  const fetchData = useCallback(async (page: number) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        page_size: itemsPerPage.toString()
      });
      const response = await getTransactions(params);
      setTransactions(response.results);
      setTotalCount(response.count);
      setTotalPages(Math.ceil(response.count / itemsPerPage));
    } catch (err: any) {
      toast.error(err.message || "Failed to fetch transactions");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (can('view_transaction')) {
        fetchData(currentPage);
    }
  }, [currentPage, fetchData, can]);

  if (authLoading) return <div className="p-10 text-center text-muted-foreground">Verifying access...</div>;
  if (!can('view_transaction')) return <div className="p-10 text-center text-destructive font-bold">Access Denied: You cannot view transactions.</div>;

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div>
                <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2">
                    <Link href="/Accounts"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Accounts</Link>
                </Button>
                <h1 className="text-3xl font-bold tracking-tight">Financial Transactions</h1>
                <p className="text-muted-foreground">View all system-generated and manual financial logs.</p>
            </div>
            <div className="bg-primary/10 px-4 py-2 rounded-lg border border-primary/20">
                <p className="text-xs font-medium text-primary uppercase">Total Records</p>
                <p className="text-xl font-bold text-primary">{totalCount}</p>
            </div>
        </header>

        <Card>
          <CardHeader className="border-b bg-muted/20">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Banknote className="h-5 w-5 text-primary" />
              Transaction History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-16">SL#</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-20"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /></TableCell></TableRow>
                ) : transactions.length > 0 ? (
                  transactions.map((tx, index) => {
                    const isCredit = ['sale', 'income', 'bank_credit', 'cash_deposit'].includes(tx.transaction_type);
                    return (
                      <TableRow key={tx.id} className="hover:bg-muted/30 transition-colors">
                        <TableCell className="text-muted-foreground font-mono">
                            {((currentPage - 1) * itemsPerPage) + index + 1}
                        </TableCell>
                        <TableCell className="text-xs font-medium">{formatDateTime(tx.date)}</TableCell>
                        <TableCell>
                          <Badge variant={getTransactionTypeVariant(tx.transaction_type)} className="capitalize text-[10px] px-2 py-0">
                            {tx.transaction_type.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-semibold">{tx.content_type_model?.replace(/([A-Z])/g, ' $1').trim() || 'Manual'}</div>
                          <div className="text-[10px] text-muted-foreground truncate max-w-[150px]">{tx.notes || 'No notes'}</div>
                        </TableCell>
                        <TableCell className={`text-right font-bold ${isCredit ? 'text-green-600' : 'text-red-600'}`}>
                          {isCredit ? '+' : '-'}{formatCurrency(tx.amount)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild variant="ghost" size="sm" className="h-8">
                            <Link href={`/Accounts/payment-transaction/${tx.id}`}>
                                <Eye className="h-4 w-4 mr-1" /> Details
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow><TableCell colSpan={6} className="text-center py-20 text-muted-foreground">No transactions found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
          
          {totalPages > 1 && (
              <CardFooter className="flex items-center justify-between border-t py-4 bg-muted/10">
                <div className="text-xs text-muted-foreground">
                  Showing <strong>{((currentPage - 1) * itemsPerPage) + 1}-{Math.min(currentPage * itemsPerPage, totalCount)}</strong> of <strong>{totalCount}</strong>
                </div>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious 
                        href="#" 
                        onClick={(e) => { e.preventDefault(); if(currentPage > 1) setCurrentPage(currentPage - 1); }} 
                        className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} 
                      />
                    </PaginationItem>
                    
                    {/* Simplified dynamic page logic here or reuse your generatePageNumbers */}
                    <PaginationItem>
                        <Badge variant="outline" className="h-9 px-4">Page {currentPage} of {totalPages}</Badge>
                    </PaginationItem>

                    <PaginationItem>
                      <PaginationNext 
                        href="#" 
                        onClick={(e) => { e.preventDefault(); if(currentPage < totalPages) setCurrentPage(currentPage + 1); }} 
                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} 
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </CardFooter>
          )}
        </Card>
      </div>
    </div>
  );
}