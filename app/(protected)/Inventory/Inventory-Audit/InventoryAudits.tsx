// app\(protected)\Inventory\Inventory-Audit\InventoryAudits.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Calendar, Search, Package, Loader2, ShieldX, Download, Eye, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { useDebounce } from "use-debounce";
import { InventoryAudit } from "./types/AuditTypes";
import { getInventoryAudits } from "./actions/audits";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Can } from "@/components/Can";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";

const ITEMS_PER_PAGE = 10;

export default function InventoryAuditsPage() {
  const [audits, setAudits] = useState<InventoryAudit[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const { can, user, loading } = useAuth();

  const fetchAudits = useCallback(async (page: number, search: string, showLoading: boolean = true) => {
    if (showLoading) {
      setPageLoading(true);
    }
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
      toast.error(`Failed to fetch inventory audits: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      if (showLoading) {
        setPageLoading(false);
      }
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!loading) {
      fetchAudits(currentPage, debouncedSearchTerm);
    }
  }, [currentPage, debouncedSearchTerm, fetchAudits, loading]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [debouncedSearchTerm]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchAudits(currentPage, debouncedSearchTerm, false);
  };

  const handleExport = async () => {
    // Check 'export' permission (Manager, Administrator)
    if (!can('export')) {
      toast.error("You don't have permission to export audit data.");
      return;
    }

    try {
      toast.loading("Preparing export...");

      // Fetch all audits without pagination for export
      const queryParams: { [key: string]: string | number } = {
        page_size: 10000, // Get all records
      };
      if (debouncedSearchTerm) queryParams.search = debouncedSearchTerm;

      const { results } = await getInventoryAudits(queryParams);

      // Convert to CSV
      const csvData = results.map(audit => ({
        'Product Name': audit.product_name,
        'Product SKU': audit.product_sku,
        'Purchased Quantity': audit.total_purchased_quantity,
        'Sold Quantity': audit.total_sold_quantity,
        'Damaged Quantity': audit.total_damaged_quantity,
        'Current Count': audit.manual_count,
        'Current Purchase Price': audit.current_purchase_price,
        'Last Audit Date': new Date(audit.last_audit_date).toLocaleString(),
        'Created At': new Date(audit.created_at).toLocaleString(),
        'Created By': audit.created_by?.full_name || audit.created_by_email || 'N/A',
        'Updated At': audit.updated_at ? new Date(audit.updated_at).toLocaleString() : 'N/A',
        'Updated By': audit.updated_by?.full_name || audit.updated_by_email || 'N/A',
      }));

      if (csvData.length === 0) {
        toast.dismiss();
        toast.warning("No data to export");
        return;
      }

      // Convert to CSV string
      const headers = Object.keys(csvData[0]);
      const csvRows = [
        headers.join(','),
        ...csvData.map(row => headers.map(header => JSON.stringify(row[header as keyof typeof row] || '')).join(','))
      ];
      const csvString = csvRows.join('\n');

      // Download CSV
      const blob = new Blob([csvString], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inventory-audit-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.dismiss();
      toast.success(`Exported ${csvData.length} audit records successfully!`);
    } catch (error) {
      toast.dismiss();
      toast.error(`Failed to export: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString();
    } catch {
      return dateString;
    }
  };

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(prev => prev - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const handlePageClick = (page: number) => {
    setCurrentPage(page);
  };

  const generatePageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);
      if (currentPage <= 2) {
        end = 4;
      }
      if (currentPage >= totalPages - 1) {
        start = totalPages - 3;
      }
      if (start > 2) {
        pages.push('...');
      }
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      if (end < totalPages - 1) {
        pages.push('...');
      }
      if (totalPages > 1) {
        pages.push(totalPages);
      }
    }
    return pages;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Check 'view' permission (User, Manager, Administrator)
  if (!can('view')) {
    return (
      <div className="w-full max-w-7xl mx-auto mt-8 text-center">
        <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
          <div className="flex flex-col items-center gap-4">
            <ShieldX className="h-12 w-12 text-red-600" />
            <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
            <p className="text-red-600">You do not have permission to view inventory audits.</p>
            <Link href="/Inventory/dashboard">
              <Button variant="outline">Go to Inventory Dashboard</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster richColors position="top-right" />
      <h1 className="text-3xl font-bold mb-8">Inventory Audit Trail</h1>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center flex-wrap gap-4">
            <CardTitle>Product Audit Records ({totalCount})</CardTitle>
            <div className="flex gap-2">
              {/* Refresh button - all authenticated users */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isRefreshing || pageLoading}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>

              {/* Export button - requires 'export' permission (Manager, Administrator) */}
              <Can perform="export">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExport}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </Can>
            </div>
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
                  <TableHead className="text-center">Purchased</TableHead>
                  <TableHead className="text-center">Sold</TableHead>
                  <TableHead className="text-center">Damaged</TableHead>
                  <TableHead className="text-center">Current Count</TableHead>
                  <TableHead>Last Audit Date</TableHead>
                  <TableHead>Current Price</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                      <span className="ml-2">Loading audit data...</span>
                    </TableCell>
                  </TableRow>
                ) : audits.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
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
                      <TableCell className="text-center font-semibold text-green-600">
                        {audit.total_purchased_quantity}
                      </TableCell>
                      <TableCell className="text-center font-semibold text-blue-600">
                        {audit.total_sold_quantity}
                      </TableCell>
                      <TableCell className="text-center font-semibold text-red-600">
                        {audit.total_damaged_quantity}
                      </TableCell>
                      <TableCell className="text-center font-bold">
                        {audit.manual_count}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{formatDate(audit.last_audit_date)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-mono">৳ {parseFloat(audit.current_purchase_price).toFixed(2)}</span>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {/* View Details - requires 'view' permission */}
                            <Can perform="view">
                              <DropdownMenuItem asChild>
                                <Link href={`/Inventory/Inventory-Audit/${audit.id}`}>
                                  <Eye className="mr-2 h-4 w-4" />
                                  View Details
                                </Link>
                              </DropdownMenuItem>
                            </Can>
                          </DropdownMenuContent>
                        </DropdownMenu>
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
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => { e.preventDefault(); handlePreviousPage(); }}
                    aria-disabled={currentPage === 1}
                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
                {generatePageNumbers().map((page, index) => (
                  <PaginationItem key={index}>
                    {page === '...' ? (
                      <span className="px-4 py-2">...</span>
                    ) : (
                      <PaginationLink
                        href="#"
                        isActive={currentPage === page}
                        onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}
                      >
                        {page}
                      </PaginationLink>
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => { e.preventDefault(); handleNextPage(); }}
                    aria-disabled={currentPage === totalPages}
                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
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