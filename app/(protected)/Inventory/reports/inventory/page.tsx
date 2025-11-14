'use client';

import React, { useState, useEffect, useCallback } from 'react';
import * as Actions from '@/app/(protected)/Inventory/reports/actions/reports';
import { generateInventoryReport } from '@/app/(protected)/Inventory/reports/actions/reports';
import * as T from '@/app/(protected)/Inventory/reports/types/ReportTypes';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Search } from "lucide-react";
import { useDebounce } from "use-debounce";

const ITEMS_PER_PAGE = 10;

function InventoryReportPage() {
  const [reports, setReports] = useState<T.InventoryReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Pagination and Search State
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebounce(search, 300);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const columns = [
    { key: 'product_name', label: 'Product Name' },
    { key: 'warehouse_name', label: 'Warehouse' },
    { key: 'quantity_in_stock', label: 'In Stock' },
    { key: 'quantity_sold', label: 'Sold' },
    { key: 'quantity_returned_by_customer', label: 'Cust. Returns' },
    { key: 'quantity_returned_to_supplier', label: 'Supp. Returns' },
    { key: 'quantity_damaged', label: 'Damaged' },
    { key: 'report_date', label: 'Report Date' },
  ];

  const fetchReports = useCallback(async (page: number, searchTerm: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        page_size: String(ITEMS_PER_PAGE),
      });
      if (searchTerm) {
        params.append('search', searchTerm);
      }

      const data = await Actions.getInventoryReports(params);
      setReports(data.results);
      setTotalCount(data.count);
      setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
    } catch (e: any) {
      setError(e.message || 'Failed to load inventory reports.');
      toast.error('Failed to load inventory reports.', { description: e.message });
    } finally {
      setLoading(false);
    }
  }, []);
  
  useEffect(() => {
    fetchReports(currentPage, debouncedSearch);
  }, [currentPage, debouncedSearch, fetchReports]);

  // Reset to page 1 when search term changes
  useEffect(() => {
    if (currentPage !== 1) {
        setCurrentPage(1);
    }
  }, [debouncedSearch]);


  const handleGenerateReport = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      const result = await generateInventoryReport();
      if (result.success) {
        toast.success("Inventory report generated successfully!", {
          description: "Fetching the latest data...",
        });
        setSearch(''); // Clear search
        if (currentPage === 1) {
            fetchReports(1, '');
        } else {
            setCurrentPage(1); // This will trigger the fetch useEffect
        }
      } else {
        toast.error("Failed to generate inventory report.", {
          description: result.message || 'An unexpected error occurred.',
        });
      }
    } catch (e: any) {
      toast.error("Failed to generate inventory reports.", {
        description: e.message || 'An unexpected error occurred.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const generatePageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);
      if (currentPage <= 2) end = 4;
      if (currentPage >= totalPages - 1) start = totalPages - 3;
      if (start > 2) pages.push('...');
      for (let i = start; i <= end; i++) pages.push(i);
      if (end < totalPages - 1) pages.push('...');
      if (totalPages > 1) pages.push(totalPages);
    }
    return pages;
  };

  const handlePreviousPage = () => { if (currentPage > 1) setCurrentPage(p => p - 1); };
  const handleNextPage = () => { if (currentPage < totalPages) setCurrentPage(p => p + 1); };
  const handlePageClick = (page: number) => setCurrentPage(page);

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Inventory Reports</h1>
      <Card>
        <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <CardTitle>Inventory Report Data</CardTitle>
                    <CardDescription>View historical inventory snapshots.</CardDescription>
                </div>
                <Button onClick={handleGenerateReport} disabled={isGenerating}>
                    {isGenerating ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating...</>
                    ) : 'Generate Latest Report'}
                </Button>
            </div>
            <div className="relative pt-4">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    type="text"
                    placeholder="Search by product name, warehouse..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 w-full md:w-1/3"
                />
            </div>
        </CardHeader>
        <CardContent>
          {loading && reports.length === 0 ? (
            <div className="flex items-center justify-center h-48">
              <Loader2 className="mr-2 h-6 w-6 animate-spin" />
              <p>Loading Inventory Reports...</p>
            </div>
          ) : error ? (
            <div className="text-red-500 text-center py-8">{error}</div>
          ) : (
            <div className="border rounded-md">
                <Table>
                <TableHeader>
                    <TableRow>
                    {columns.map(column => (
                        <TableHead key={column.key}>{column.label}</TableHead>
                    ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {reports.length > 0 ? (
                    reports.map((report, index) => (
                        <TableRow key={`${report.product}-${report.warehouse}-${index}`}>
                        {columns.map(column => (
                            <TableCell key={column.key} className={typeof report[column.key as keyof T.InventoryReport] === 'number' ? 'text-center' : ''}>
                            {report[column.key as keyof T.InventoryReport]}
                            </TableCell>
                        ))}
                        </TableRow>
                    ))
                    ) : (
                    <TableRow>
                        <TableCell colSpan={columns.length} className="text-center h-24">
                         {debouncedSearch ? "No reports match your search." : "No reports found."}
                        </TableCell>
                    </TableRow>
                    )}
                </TableBody>
                </Table>
            </div>
          )}
        </CardContent>
        {totalPages > 1 && (
            <CardFooter className="flex items-center justify-between border-t py-4">
              <div className="text-xs text-muted-foreground">
                Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> reports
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

export default InventoryReportPage;