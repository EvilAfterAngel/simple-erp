// app\(protected)\Accounts\reports\warehouse\page.tsx

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Search, Loader2, Calendar, FileText } from 'lucide-react';
import { format } from 'date-fns';

// Import utility functions
import { formatDateOnly, formatTimeOnly } from '@/lib/utils/utils';

import { getAllBranches } from '@/app/pos/branch/actions/Branchactions';
import { generateWarehouseReport, getWarehouseReports } from '../actions/reportactions';
import type { Branch } from '@/app/pos/branch/types/branchtypes';
import type { WarehouseReport } from '../types/reporttypes';

const ITEMS_PER_PAGE = 10;

export default function WarehouseReportsPage() {
  const [reports, setReports] = useState<WarehouseReport[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [branches, setBranches] = useState<Branch[]>([]); // Using branches for filtering context
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingFilters, setIsLoadingFilters] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // State for filtering by branch/warehouse
  const [selectedBranch, setSelectedBranch] = useState<string | undefined>(undefined);
  // State for generation date (defaults to today)
  const [reportDate, setReportDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  
  const [currentPage, setCurrentPage] = useState(1);
  const router = useRouter();

  useEffect(() => {
    const fetchFilterData = async () => {
      try {
        setIsLoadingFilters(true);
        // Assuming getAllBranches provides the necessary list for filtering warehouse reports
        const branchesData = await getAllBranches();
        setBranches(Array.isArray(branchesData) ? branchesData : []);
      } catch (err) {
        setError('Failed to load filter data (Branches)');
        console.error('Error fetching filter data:', err);
        setBranches([]);
      } finally {
        setIsLoadingFilters(false);
      }
    };

    fetchFilterData();
  }, []);

  const fetchReports = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const queryParams: { [key: string]: string | number } = {
        page: currentPage,
        page_size: ITEMS_PER_PAGE,
      };
      
      if (searchTerm) queryParams.search = searchTerm;
      if (selectedBranch && selectedBranch !== 'all-branches') {
        // Assume backend filtering handles 'branch' parameter to filter by associated warehouse
        queryParams.warehouse__branch = selectedBranch;
      }

      const data = await getWarehouseReports(queryParams);
      setReports(data.results);
      setTotalCount(data.count);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(`Failed to load reports: ${errorMessage}`);
      console.error('Error fetching reports:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, searchTerm, selectedBranch]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedBranch]);

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedBranch(undefined);
  };

  const handleBranchChange = (value: string) => {
    setSelectedBranch(value === 'all-branches' ? undefined : value);
  };

  const handleGenerateReport = async () => {
    try {
      setIsGenerating(true);
      setError(null);
      
      // Generation uses the date provided. It will run for ALL warehouses on that date.
      const payload = { report_date: reportDate };
      
      await generateWarehouseReport(payload);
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
          <CardTitle>Warehouse Activity Reports</CardTitle>
          <CardDescription>
            Generate and view reports detailing product movement (stock, sales, returns) within each physical warehouse for a specific day.
          </CardDescription>
        </CardHeader>        
        <CardContent>
          <div className="mb-6 p-4 bg-muted rounded-lg">
            <h3 className="font-medium mb-3">Generate New Report Snapshot</h3>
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
            <div className="lg:col-span-2 relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by warehouse name or date..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            
            <Select
              value={selectedBranch || 'all-branches'}
              onValueChange={handleBranchChange}
              disabled={isLoadingFilters}
            >
              <SelectTrigger>
                <SelectValue placeholder="Filter by Branch" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-branches">All Branches</SelectItem>
                {Array.isArray(branches) && branches.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id.toString()}>
                    {branch.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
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
                  <TableHead>Warehouse</TableHead>
                  <TableHead>Current Stock</TableHead>
                  <TableHead>Total Sold (Day)</TableHead>
                  <TableHead>Returns To WH (Day)</TableHead>
                  <TableHead>Damaged (Day)</TableHead>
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
                      No warehouse reports found. Generate a snapshot above.
                    </TableCell>
                  </TableRow>
                ) : (
                  reports.map((report) => (
                    <TableRow 
                      key={report.id}
                      onClick={() => router.push(`/Accounts/reports/warehouse/${report.id}`)} 
                      className="cursor-pointer hover:bg-muted/50"
                    >
                      <TableCell className="font-medium">#{report.id}</TableCell>
                      <TableCell>{formatDateOnly(report.report_date)}</TableCell>
                      <TableCell>{report.warehouse?.warehouse_name || 'N/A'}</TableCell>
                      <TableCell className="font-semibold">{report.total_products_in_stock}</TableCell>
                      <TableCell>{report.total_sold_from_warehouse}</TableCell>
                      <TableCell>{report.total_returned_to_warehouse}</TableCell>
                      <TableCell>{report.total_damaged_in_warehouse}</TableCell>
                      <TableCell className="text-right">
                         <Button 
                            variant="outline" 
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/Accounts/reports/warehouse/${report.id}`);
                            }}
                          >
                            View Details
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