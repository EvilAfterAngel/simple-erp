'use client';
import { useState, useEffect } from 'react';
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogTrigger,} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PlusCircle,Coins } from "lucide-react";
import { DepositForm } from './DepositForm';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationNext } from "@/components/ui/pagination";
import { CentralCashDeposit } from '../types/cctypes';
import { getCentralCashDeposits } from '../actions/ccactions';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';
import { Can } from '@/components/Can';


export default function DepositsList() {
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deposits, setDeposits] = useState<CentralCashDeposit[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const params = new URLSearchParams({ page: currentPage.toString(), page_size: itemsPerPage.toString() });
        const response = await getCentralCashDeposits(params);
        if (response && response.results) {
          setDeposits(response.results);
          setTotalCount(response.count);
          setTotalPages(Math.ceil(response.count / itemsPerPage));
        } else {
          throw new Error("Invalid data format received from the server.");
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch deposits';
        setError(errorMessage);
        console.error('Error fetching deposits:', err);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, [currentPage]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const getPaginationRange = () => {
    const range = [];
    const maxVisiblePages = 5;
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) { range.push(i); }
    } else {
      const leftBound = Math.max(1, currentPage - 2);
      const rightBound = Math.min(totalPages, currentPage + 2);
      if (leftBound > 1) { range.push(1); if (leftBound > 2) { range.push('...'); } }
      for (let i = leftBound; i <= rightBound; i++) { range.push(i); }
      if (rightBound < totalPages) { if (rightBound < totalPages - 1) { range.push('...'); } range.push(totalPages); }
    }
    return range;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4">Loading deposits...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center text-red-600 bg-red-100 p-4 rounded-lg">
          <p className="font-bold">Error loading deposits</p>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <Card className="max-w-7xl mx-auto">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-2xl font-bold flex items-center gap-2">
              <Coins className="h-6 w-6" />
              <span>Central Cash Deposits</span>
            </CardTitle>
            <Can perform="add_centralcashdeposit">
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button><PlusCircle className="mr-2 h-4 w-4" /> Create Deposit</Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Create New Deposit</DialogTitle>
                  </DialogHeader>
                  <DepositForm onFormSuccess={() => setIsDialogOpen(false)} />
                </DialogContent>
              </Dialog>
            </Can>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No#</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deposits.length > 0 ? (
                  deposits.map((deposit, index) => (
                    <TableRow key={deposit.id}>
                         <TableCell>
                        {(currentPage - 1) * itemsPerPage + index + 1}
                      </TableCell>
                      <TableCell className="font-medium">{deposit.central_cash_name}</TableCell>
                      <TableCell>{formatDateTime(deposit.date)}</TableCell>
                      <TableCell>{deposit.user_email}</TableCell>
                      <TableCell>{deposit.notes || 'N/A'}</TableCell>
                      <TableCell className="text-right">{formatCurrency(deposit.amount)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">No deposits found.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 && (
            <div className="mt-6 flex flex-col items-center gap-4">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePageChange(currentPage - 1); }} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} />
                  </PaginationItem>
                  {getPaginationRange().map((page, index) => (
                    <PaginationItem key={index}>
                      {page === '...' ? (
                        <span>...</span>
                      ) : (
                        <PaginationLink href="#" onClick={(e) => { e.preventDefault(); handlePageChange(page as number); }} isActive={currentPage === page}>
                          {page}
                        </PaginationLink>
                      )}
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext href="#" onClick={(e) => { e.preventDefault(); handlePageChange(currentPage + 1); }} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
              <div className="text-sm text-muted-foreground">
                Page {currentPage} of {totalPages} (Showing up to {itemsPerPage} of {totalCount} deposits)
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}