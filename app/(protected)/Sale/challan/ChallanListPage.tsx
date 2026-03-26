// app\(protected)\Sale\challan\ChallanListPage.tsx
"use client";

import { useState, useEffect, useCallback } from 'react';
import { Search, Truck, Eye } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { useRouter } from 'next/navigation';
import { useDebounce } from 'use-debounce';
import { toast } from "sonner";
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { cn } from "@/lib/utils";
import { formatDate } from '@/lib/utils/utils';
import { getChallans } from './actions/challanActions';
import { Challan, ChallanListQueryParams, ChallanStatus } from './types/challanTypes';
import { Toaster } from "@/components/ui/sonner";

const ITEMS_PER_PAGE = 10;

const getStatusBadgeClasses = (status: ChallanStatus) => {
  switch (status) {
    case 'delivered':
      return 'bg-green-100 text-green-800 border-green-200 hover:bg-green-200';
    case 'in_progress':
      return 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200';
    case 'booking':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-200';
    case 'returned':
    case 'exchanged':
      return 'bg-red-100 text-red-800 border-red-200 hover:bg-red-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200';
  }
};

export default function ChallanListPage() {
  const router = useRouter();
  const [challans, setChallans] = useState<Challan[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const startSerialNumber = (currentPage - 1) * ITEMS_PER_PAGE + 1;

  const fetchChallans = useCallback(async (page: number, search: string) => {
    setLoading(true);
    try {
      const queryParams: ChallanListQueryParams = {
        page: page,
        page_size: ITEMS_PER_PAGE,
      };

      if (search) queryParams.search = search;
      
      const { results, count } = await getChallans(queryParams);
      
      setChallans(results);
      setTotalCount(count);
      setTotalPages(Math.ceil(count / ITEMS_PER_PAGE));
    } catch (err) {
      toast.error('Failed to fetch challans');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChallans(currentPage, debouncedSearchTerm);
  }, [currentPage, debouncedSearchTerm, fetchChallans]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [debouncedSearchTerm]);

  // --- PAGINATION HANDLERS ---
  const handlePreviousPage = () => {
    if (currentPage > 1) setCurrentPage(prev => prev - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(prev => prev + 1);
  };

  const handlePageClick = (page: number) => setCurrentPage(page);

  const generatePageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('...');
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (currentPage < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="w-full max-w-7xl mx-auto mt-8">
      <Toaster />
      <h1 className="text-3xl font-bold mb-8 flex items-center">
        <Truck className="mr-3 h-8 w-8" />
        Delivery Challans
      </h1>
      
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>All Deliveries ({totalCount})</CardTitle>
            {/* Removed "Create New Challan" button */}
          </div>
        </CardHeader>

        {/* Search Section */}
        <div className="px-6 pb-4 border-b">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              type="search" 
              placeholder="Search by challan #, invoice #, customer name, status..." 
              className="pl-8 w-full" 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
            />
          </div>
        </div>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">SL#</TableHead>
                <TableHead>Challan ID</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Delivery Date</TableHead>
                <TableHead className="text-right w-40">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: ITEMS_PER_PAGE }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-28 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : challans.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No challans found.
                  </TableCell>
                </TableRow>
              ) : (
                challans.map((challan, index) => (
                  <TableRow key={challan.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium">{startSerialNumber + index}</TableCell>
                    <TableCell className="font-mono text-sm">CH-{challan.id}</TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {challan.invoice.invoice_number}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{challan.invoice.customer.customer_name}</div>
                        <div className="text-sm text-muted-foreground">{challan.invoice.customer.phone_number1}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("capitalize font-normal", getStatusBadgeClasses(challan.status))}>
                        {challan.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={cn(
                        "text-sm",
                        !challan.delivery_date || challan.delivery_date === 'N/A' ? "text-muted-foreground italic" : "text-foreground"
                      )}>
                        {challan.delivery_date && challan.delivery_date !== 'N/A' ? formatDate(challan.delivery_date) : 'Not scheduled'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="outline" size="sm" className="h-8">
                        <Link href={`/Sale/challan/${challan.id}`}>
                          <Eye className="mr-2 h-3 w-3" />
                          View Details
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>

        {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between border-t py-4">
            <div className="text-xs text-muted-foreground">
              Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> challans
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
                      <span className="px-4 py-2 text-muted-foreground">...</span>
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