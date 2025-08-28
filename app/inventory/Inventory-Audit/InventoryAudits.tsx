"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Calendar, Search, Package } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

import { InventoryAudit } from "./types/AuditTypes";
import { getInventoryAudits } from "./actions/audits";

const ITEMS_PER_PAGE = 10;

// A simple debounce hook to delay API calls while typing
function useDebounce(value: string, delay: number) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => { setDebouncedValue(value); }, delay);
    return () => { clearTimeout(handler); };
  }, [value, delay]);
  return debouncedValue;
}

export default function InventoryAuditsPage() {
  const [audits, setAudits] = useState<InventoryAudit[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const fetchAudits = useCallback(async (page: number, search: string) => {
    setPageLoading(true);
    try {
      const queryParams: { [key: string]: string | number } = {
        page: page,
        page_size: ITEMS_PER_PAGE
      };

      if (search) queryParams.search = search;

      const { results, count } = await getInventoryAudits(queryParams);
      
      setAudits(results);
      setTotalCount(count);
      setTotalPages(Math.ceil(count / ITEMS_PER_PAGE));
    } catch (error) {
      console.error("Failed to fetch inventory audits:", error);
      toast.error("Failed to fetch inventory audits");
    } finally {
      setPageLoading(false);
    }
  }, []);

  // Effect to fetch data when page or search term changes
  useEffect(() => {
    fetchAudits(currentPage, debouncedSearchTerm);
  }, [currentPage, debouncedSearchTerm, fetchAudits]);
  
  // Effect to reset to page 1 when search term changes
  useEffect(() => {
    if (currentPage !== 1 && debouncedSearchTerm) {
      setCurrentPage(1);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearchTerm]);


  const formatDate = (dateString: string) => new Date(dateString).toLocaleString();
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    return pages;
  };
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  return (
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster />
      <h1 className="text-3xl font-bold mb-8">Inventory Audit</h1>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Product Audit Trail</CardTitle>
            {/* "Add New" button is intentionally removed as audits are system-generated and not created manually */}
          </div>
        </CardHeader>
        
        <div className="px-6 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              type="text"
              placeholder="Search by Product Name or SKU..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">SL#</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Purchased</TableHead>
                  <TableHead>Sold</TableHead>
                  <TableHead>Damaged</TableHead>
                  <TableHead>Current Count</TableHead>
                  <TableHead>Last Audit Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">Loading audit data...</TableCell>
                  </TableRow>
                ) : audits.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      {searchTerm ? "No products match your search." : "No audit data found."}
                    </TableCell>
                  </TableRow>
                ) : (
                  audits.map((audit, index) => (
                    <TableRow key={audit.id}>
                      <TableCell className="text-center font-medium">{startIndex + index + 1}</TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <div>{audit.product_name}</div>
                            <div className="text-xs text-muted-foreground">SKU: {audit.product_sku}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{audit.total_purchased_quantity}</TableCell>
                      <TableCell>{audit.total_sold_quantity}</TableCell>
                      <TableCell className="text-red-600">{audit.total_damaged_quantity}</TableCell>
                      <TableCell>
                        <span>{audit.manual_count}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{formatDate(audit.last_audit_date)}</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        
        {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between border-t py-4">
            <div className="text-xs text-muted-foreground">
              Showing{" "}
              <strong>
                {totalCount > 0 ? startIndex + 1 : 0}-{Math.min((startIndex + ITEMS_PER_PAGE), totalCount)}
              </strong>{" "}
              of <strong>{totalCount}</strong> records
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); if (currentPage > 1) setCurrentPage(currentPage - 1); }}
                    aria-disabled={currentPage === 1} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
                {getPageNumbers().map((pageNum) => (
                  <PaginationItem key={pageNum}>
                    <PaginationLink href="#" isActive={currentPage === pageNum} onClick={(e) => { e.preventDefault(); setCurrentPage(pageNum); }}>
                      {pageNum}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext href="#" onClick={(e) => { e.preventDefault(); if (currentPage < totalPages) setCurrentPage(currentPage + 1); }}
                    aria-disabled={currentPage === totalPages} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </CardFooter> 
        )}
      </Card>
    </div>
  );
}