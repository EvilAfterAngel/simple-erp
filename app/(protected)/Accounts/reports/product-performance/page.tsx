'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Search, Loader2, Calendar, FileText, BarChart } from 'lucide-react';
import { format } from 'date-fns';

// Import utility functions
import { formatDateOnly, formatTimeOnly } from '@/lib/utils/utils';

import { generateProductPerformanceReport, getProductPerformanceReports } from '../actions/reportactions';
import type { ProductPerformanceReport } from '../types/reporttypes';

const ITEMS_PER_PAGE = 10;

export default function ProductPerformanceReportsPage() {
  const [reports, setReports] = useState<ProductPerformanceReport[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // State for generation date (defaults to today)
  const [reportDate, setReportDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  
  const [currentPage, setCurrentPage] = useState(1);
  const router = useRouter();

  // 1. Define fetchReports to take arguments explicitly
  const fetchReports = useCallback(async (page: number, search: string) => {
    // Safety check for invalid page number, although the API should handle it gracefully,
    // this prevents sending page=0 or page=NaN
    if (page < 1) return; 
    
    try {
      setIsLoading(true);
      setError(null);
      
      const queryParams: { [key: string]: string | number } = {
        page: page,
        page_size: ITEMS_PER_PAGE,
      };
      
      if (search) queryParams.search = search;
      
      const data = await getProductPerformanceReports(queryParams);
      setReports(data.results);
      setTotalCount(data.count);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(`Failed to load reports: ${errorMessage}`);
      console.error('Error fetching reports:', err);
    } finally {
      setIsLoading(false);
    }
  }, []); // Stable dependency array

  // 2. Effect to handle search/filter changes (resets page to 1)
  useEffect(() => {
    if (currentPage !== 1) {
      // If we are on a page > 1, reset to 1. The subsequent currentPage change will trigger fetch.
      setCurrentPage(1);
    } else {
      // If we are already on page 1, the state won't change, so force the fetch here.
      fetchReports(1, searchTerm);
    }
  }, [searchTerm]); // Triggered when search input changes

  // 3. Effect to handle pagination changes
  useEffect(() => {
    // This effect runs whenever currentPage changes (either by pagination click or filter reset)
    // We rely on the fetchReports dependency list not changing often.
    fetchReports(currentPage, searchTerm);
  }, [currentPage]); // Triggered when pagination changes

  const clearFilters = () => {
    setSearchTerm('');
    // Setting searchTerm to '' triggers the useEffect chain above
  };

  const handleGenerateReport = async () => {
    try {
      setIsGenerating(true);
      setError(null);
      
      // Send the report date, though the backend model uses timezone.now() internally
      const payload = { report_date: reportDate }; 
      
      await generateProductPerformanceReport(payload);
      // After generation, reset page to 1 and refetch the list
      setCurrentPage(1);
      if (searchTerm === '') {
        fetchReports(1, '');
      }
      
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
          <CardTitle className='flex items-center gap-2'>
            <BarChart className='h-6 w-6' />
            Product Performance Reports
          </CardTitle>
          <CardDescription>
            Analyzes sales, returns, and exchanges for each product since inception up to the snapshot date.
          </CardDescription>
        </CardHeader>        
        <CardContent>
          <div className="mb-6 p-4 bg-muted rounded-lg">
            <h3 className="font-medium mb-3">Generate New Performance Snapshot</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
              
              <div className="relative">
                <Calendar className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="date"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                  className="pl-8"
                  placeholder="Snapshot Date"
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
            <div className="lg:col-span-3 relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by product name or SKU..."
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
                  <TableHead>Snapshot Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Units Sold</TableHead>
                  <TableHead>Customer Returns</TableHead>
                  <TableHead>Customer Exchanges</TableHead>
                  <TableHead>Generated At</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <div className="flex items-center justify-center">
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Loading reports...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : error && !reports.length ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-destructive">
                      {error}
                    </TableCell>
                  </TableRow>
                ) : reports.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      No product performance reports found. Generate a snapshot above.
                    </TableCell>
                  </TableRow>
                ) : (
                  reports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">#{report.id}</TableCell>
                      <TableCell>{formatDateOnly(report.report_date)}</TableCell>
                      {/* Assuming product_name and product_sku are available via the serializer */}
                      <TableCell>{report.product_name || `Product ID: ${report.product}`}</TableCell>
                      <TableCell className='font-medium text-green-600'>{report.total_units_sold}</TableCell>
                      <TableCell className='text-orange-600'>{report.total_units_returned_by_customer}</TableCell>
                      <TableCell>{report.total_units_exchanged_by_customer}</TableCell>
                      <TableCell>
                        <div>
                          <div>{formatDateOnly(report.report_date)}</div>
                          <div className="text-xs text-muted-foreground">{formatTimeOnly(report.report_date)}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                         <Button 
                            variant="outline" 
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              // Direct view link might not exist for granular reports unless combined view is built
                              router.push(`/Accounts/reports/product-performance/${report.id}`);
                            }}
                          >
                            View
                          </Button>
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