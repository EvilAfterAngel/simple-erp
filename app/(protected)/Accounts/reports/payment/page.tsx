// app\(protected)\Accounts\reports\payment\page.tsx

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Search, Loader2, Calendar, FileText, Filter } from 'lucide-react';
import { format } from 'date-fns';

// Import utility functions
import { formatDateOnly, formatTimeOnly, formatCurrency } from '@/lib/utils/utils';

import { generatePaymentReport, getPaymentReports } from '../actions/reportactions';
import type { PaymentReport } from '../types/reporttypes';

const ITEMS_PER_PAGE = 10;

// Filter options for report type (matching the model's report_type field)
const REPORT_TYPE_OPTIONS = [
    { value: 'Total Customer Payments', label: 'Customer Payments' },
    { value: 'Total Supplier Payments', label: 'Supplier Payments' },
];

export default function PaymentReportsPage() {
  const [reports, setReports] = useState<PaymentReport[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string | undefined>(undefined);
  
  // Payment reports are generated for the current day regardless of date input, 
  // but we can optionally allow date input for filtering past reports.
  const [reportDate, setReportDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  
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
      if (selectedType) queryParams.report_type = selectedType;

      const data = await getPaymentReports(queryParams);
      setReports(data.results);
      setTotalCount(data.count);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(`Failed to load reports: ${errorMessage}`);
      console.error('Error fetching reports:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, searchTerm, selectedType]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedType]);

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedType(undefined);
  };

  const handleTypeChange = (value: string) => {
    setSelectedType(value === 'all' ? undefined : value);
  };

  const handleGenerateReport = async () => {
    try {
      setIsGenerating(true);
      setError(null);
      
      // PaymentReport uses the classmethod generate_report() which defaults to today. 
      // We pass the report_date for backend consistency if the BE requires it for routing, 
      // but it typically doesn't use the date for calculation in this specific model.
      const payload = { report_date: reportDate };
      
      await generatePaymentReport(payload);
      await fetchReports(); // Refresh the report list
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(`Failed to generate report: ${errorMessage}`);
      console.error('Error generating report:', err);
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
          <CardTitle>Payment Reports</CardTitle>
          <CardDescription>
            Generate and view daily summaries of payments received from customers and payments made to suppliers.
          </CardDescription>
        </CardHeader>        
        <CardContent>
          <div className="mb-6 p-4 bg-muted rounded-lg">
            <h3 className="font-medium mb-3">Generate New Daily Snapshot</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
              
              <div className="relative">
                <Calendar className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="date"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                  className="pl-8"
                  placeholder="Report Date"
                  // Note: The BE typically uses this date for recording the snapshot, but calculates based on all current data.
                />
              </div>
              
              <Button
                onClick={handleGenerateReport}
                disabled={isGenerating || !reportDate}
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
                    Generate Snapshot
                  </>
                )}
              </Button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="lg:col-span-2 relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by date or report type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>            

            <div className="relative">
                <Filter className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <select
                    value={selectedType || 'all'}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-8 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <option value="all">Filter by Report Type</option>
                    {REPORT_TYPE_OPTIONS.map((type) => (
                        <option key={type.value} value={type.value}>
                            {type.label}
                        </option>
                    ))}
                </select>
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
                  <TableHead>Report Date</TableHead>
                  <TableHead>Report Type</TableHead>
                  <TableHead>Total Amount</TableHead>
                  <TableHead>Generated At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      <div className="flex items-center justify-center">
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Loading reports...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : error && !reports.length ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-destructive">
                      {error}
                    </TableCell>
                  </TableRow>
                ) : reports.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      No payment reports found. Generate a snapshot above.
                    </TableCell>
                  </TableRow>
                ) : (
                  reports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">#{report.id}</TableCell>
                      <TableCell>{formatDateOnly(report.report_date)}</TableCell>
                      <TableCell>{report.report_type}</TableCell>
                      <TableCell className="font-semibold text-green-600">{formatCurrency(report.total_amount)}</TableCell>
                      <TableCell>
                        <div>
                          <div>{formatDateOnly(report.report_date)}</div>
                          <div className="text-xs text-muted-foreground">{formatTimeOnly(report.report_date)}</div>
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