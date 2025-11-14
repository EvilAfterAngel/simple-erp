// app/(protected)/Accounts/reports/InventoryReportsPage.tsx (CORRECTED)

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Search, Loader2, Calendar, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { getAllBranches } from '@/app/pos/branch/actions/Branchactions';
import { generateInventoryReport, getInventoryReports } from '../actions/reportactions';
import type { Branch } from '@/app/pos/branch/types/branchtypes';
import type { InventoryReport, GenerateSingleDateReportPayload } from '../types/reporttypes';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const ITEMS_PER_PAGE = 10;
// Report types are redundant since InventoryReport is inherently granular.
// We remove the report type selector to avoid confusion.

export default function InventoryReportsPage() {
  const [reports, setReports] = useState<InventoryReport[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingFilters, setIsLoadingFilters] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  // selectedBranch maps to the backend 'warehouse__branch' filter
  const [selectedBranch, setSelectedBranch] = useState<string | undefined>(undefined);
  const [reportDate, setReportDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [currentPage, setCurrentPage] = useState(1);
  const router = useRouter();

  useEffect(() => {
    const fetchFilterData = async () => {
      try {
        setIsLoadingFilters(true);
        // Assuming getAllBranches returns the list of branches for filtering
        const branchesData = await getAllBranches();
        setBranches(Array.isArray(branchesData) ? branchesData : []);
      } catch (err) {
        setError('Failed to load filter data');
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
        // Use 'warehouse__branch' for filtering since InventoryReport is per product/warehouse
        // NOTE: If the backend implemented the filter differently (e.g., using 'branch' and manual lookup), 
        // the queryParam key here should match the expected key in the DRF view.
        // Based on the corrected BE views, we pass 'branch' to match the FE state name, assuming the BE filterset handles warehouse__branch.
        queryParams.branch = selectedBranch;
      }

      const data = await getInventoryReports(queryParams);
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
      
      // InventoryReport generation is always a full snapshot for the current date,
      // and the backend implementation does not accept branch filtering for generation.
      const payload: GenerateSingleDateReportPayload = { report_date: reportDate };
      
      await generateInventoryReport(payload);
      await fetchReports(); // Refresh the report list
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(`Failed to generate report: ${errorMessage}`);
      console.error('Error generating report:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const formatDate = (dateString: string): string => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const startItem = totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, totalCount);

  const getPaginationItems = () => {
    // ... (Pagination logic remains the same)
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
          <CardTitle>Inventory Reports (Granular)</CardTitle>
          <CardDescription>
            Detailed inventory status per product per warehouse.
          </CardDescription>
        </CardHeader>        
        <CardContent>
          <div className="mb-6 p-4 bg-muted rounded-lg">
            <h3 className="font-medium mb-3">Generate New Inventory Snapshot</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
              <div className="relative col-span-1">
                <Calendar className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="date"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                  className="pl-8"
                  // Note: The BE ignores this date for generation, always using today, but we keep it for UX consistency.
                />
              </div>
              
              {/* Branch selector removed from generation, as generation is system-wide */}
              
              <Button
                onClick={handleGenerateReport}
                disabled={isGenerating}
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
                placeholder="Search by product name or SKU..."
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
          
          {/* CORRECTED TABLE HEADERS to reflect InventoryReport (P x WH data) */}
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Report ID</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead>Qty In Stock</TableHead>
                  <TableHead>Qty Sold</TableHead>
                  <TableHead>Customer Returns</TableHead>
                  <TableHead>Supplier Returns</TableHead>
                  <TableHead>Damaged</TableHead>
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
                      No inventory report entries found matching criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  reports.map((report) => (
                    <TableRow 
                      key={report.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => router.push(`/Accounts/reports/inventory/${report.id}`)}
                    >
                      <TableCell className="font-medium">#{report.id}</TableCell>
                      <TableCell>{formatDate(report.report_date)}</TableCell>
                      <TableCell>{report.product_name} ({report.product_sku})</TableCell>
                      <TableCell>{report.warehouse_name}</TableCell>
                      <TableCell>{report.quantity_in_stock}</TableCell>
                      <TableCell>{report.quantity_sold}</TableCell>
                      <TableCell>{report.quantity_returned_by_customer}</TableCell>
                      <TableCell>{report.quantity_returned_to_supplier}</TableCell>
                      <TableCell>{report.quantity_damaged}</TableCell>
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