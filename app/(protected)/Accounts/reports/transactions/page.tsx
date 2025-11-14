// app\(protected)\Accounts\reports\transactions\page.tsx

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Search, Loader2, Calendar, FileText, ArrowRightLeft } from 'lucide-react';
import { format, subDays } from 'date-fns';

// Import utility functions
import { formatDateOnly, formatTimeOnly, formatCurrency } from '@/lib/utils/utils';

import { generateTransactionReport, getTransactionReports } from '../actions/reportactions';
import type { TransactionReport } from '../types/reporttypes';

const ITEMS_PER_PAGE = 10;

export default function TransactionReportsPage() {
  const [reports, setReports] = useState<TransactionReport[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // State for date range filtering and generation
  const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  
  const [currentPage, setCurrentPage] = useState(1);
  const router = useRouter();

  const fetchReports = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const queryParams: { [key: string]: string | number } = {
        page: currentPage,
        page_size: ITEMS_PER_PAGE,
      };
      
      if (searchTerm) queryParams.search = searchTerm;
      // Filter existing reports by the date range they cover
      // NOTE: This filters existing reports, not generates a new one.
      if (startDate) queryParams.start_date = startDate;
      if (endDate) queryParams.end_date = endDate;

      const data = await getTransactionReports(queryParams);
      setReports(data.results);
      setTotalCount(data.count);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(`Failed to load reports: ${errorMessage}`);
      console.error('Error fetching transaction reports:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, searchTerm, startDate, endDate]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, startDate, endDate]);

  const clearFilters = () => {
    setSearchTerm('');
    // Reset date range to last 30 days
    setStartDate(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
    setEndDate(format(new Date(), 'yyyy-MM-dd'));
  };

  const handleGenerateReport = async () => {
    try {
      setIsGenerating(true);
      setError(null);
      
      if (!startDate || !endDate) {
        throw new Error("Both start date and end date must be selected to generate a Transaction Report.");
      }
      
      await generateTransactionReport({ start_date: startDate, end_date: endDate });
      await fetchReports(); // Refresh the report list
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(`Failed to generate report: ${errorMessage}`);
      console.error('Error generating transaction report:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const startItem = totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, totalCount);

  const getPaginationItems = () => {
    const items = [];
    const maxVisiblePages = 5;
    
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    if (startPage > 1) {
      items.push(
        <PaginationItem key={1}>
          <PaginationLink onClick={() => setCurrentPage(1)}>1</PaginationLink>
        </PaginationItem>
      );
      if (startPage > 2) {
        items.push(<PaginationItem key="ellipsis1"><PaginationEllipsis /></PaginationItem>);
      }
    }
    
    for (let i = startPage; i <= endPage; i++) {
      items.push(
        <PaginationItem key={i}>
          <PaginationLink
            isActive={currentPage === i}
            onClick={() => setCurrentPage(i)}
          >
            {i}
          </PaginationLink>
        </PaginationItem>
      );
    }
    
    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        items.push(<PaginationItem key="ellipsis2"><PaginationEllipsis /></PaginationItem>);
      }
      items.push(
        <PaginationItem key={totalPages}>
          <PaginationLink onClick={() => setCurrentPage(totalPages)}>
            {totalPages}
          </PaginationLink>
        </PaginationItem>
      );
    }

    return items;
  };

  return (
    <div className="container mx-auto py-6">
      <Card>
        <CardHeader>
          <CardTitle>Transaction Reports</CardTitle>
          <CardDescription>
            Generate and view a summary of all financial transactions (sales, refunds, payments, expenses, income, transfers) for specific date ranges.
          </CardDescription>
        </CardHeader>        
        <CardContent>
          <div className="mb-6 p-4 bg-muted rounded-lg">
            <h3 className="font-medium mb-3">Generate New Report</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-4">
              
              <div className="relative">
                <Calendar className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="pl-8"
                  placeholder="Start Date"
                />
              </div>
              
              <div className="relative">
                <Calendar className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="pl-8"
                  placeholder="End Date"
                />
              </div>
              
              <Button
                onClick={handleGenerateReport}
                disabled={isGenerating || !startDate || !endDate}
                className="col-span-1 md:col-span-2 lg:col-span-1"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <FileText className="mr-2 h-4 w-4" />
                    Generate Report
                  </>
                )}
              </Button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="lg:col-span-3 relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by date range..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>            
            
            <Button
              variant="outline"
              onClick={clearFilters}
              className="w-full"
            >
              Clear Filters
            </Button>
          </div>
          
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Date Range</TableHead>
                  <TableHead>Sales (IN)</TableHead>
                  <TableHead>Income (IN)</TableHead>
                  <TableHead>Refunds (OUT)</TableHead>
                  <TableHead>Supplier Pymt (OUT)</TableHead>
                  <TableHead>Expenses (OUT)</TableHead>
                  <TableHead className="text-center"><ArrowRightLeft className="h-4 w-4 inline mr-1" /> Transfers</TableHead>
                  <TableHead>Generated At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
                      <div className="flex items-center justify-center">
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Loading reports...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : error && !reports.length ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-destructive">
                      {error}
                    </TableCell>
                  </TableRow>
                ) : reports.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
                      No transaction reports found. Generate a report above.
                    </TableCell>
                  </TableRow>
                ) : (
                  reports.map((report) => (
                    <TableRow key={report.id} onClick={() => router.push(`/Accounts/reports/transactions/${report.id}`)} className="cursor-pointer hover:bg-muted/50">
                      <TableCell className="font-medium">#{report.id}</TableCell>
                      <TableCell>
                        {formatDateOnly(report.start_date)} - {formatDateOnly(report.end_date)}
                      </TableCell>
                      <TableCell className="text-green-600 font-medium">{formatCurrency(report.total_sales)}</TableCell>
                      <TableCell className="text-green-600">{formatCurrency(report.total_income)}</TableCell>
                      <TableCell className="text-red-600">{formatCurrency(report.total_refunds)}</TableCell>
                      <TableCell className="text-red-600">{formatCurrency(report.total_supplier_payments)}</TableCell>
                      <TableCell className="text-red-600">{formatCurrency(report.total_expenses)}</TableCell>
                      <TableCell className="text-center">{formatCurrency(report.total_transfers)}</TableCell>
                      <TableCell>
                        <div>
                          <div>{formatDateOnly(report.generated_at)}</div>
                          <div className="text-xs text-muted-foreground">{formatTimeOnly(report.generated_at)}</div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-sm text-muted-foreground">
            Showing {startItem}-{endItem} of {totalCount} reports
          </div>          
          {totalPages > 1 && (
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
                {getPaginationItems()}
                <PaginationItem>
                  <PaginationNext
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}