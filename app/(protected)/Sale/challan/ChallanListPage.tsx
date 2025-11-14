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
import { formatDateTime } from '@/lib/utils/utils';
import { getChallans } from './actions/challanActions';
import { Challan, ChallanListQueryParams, ChallanStatus } from './types/challanTypes';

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

  const generatePageNumbers = () => {
    const pages: (number | string)[] = [];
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

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center">
          <Truck className="mr-3 h-8 w-8" />
          Delivery Challans
        </h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>All Deliveries ({totalCount})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <Input
                placeholder="Search by challan #, invoice #, customer name, status..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Challan ID</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Delivery Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: ITEMS_PER_PAGE }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell colSpan={6}><Skeleton className="h-5 w-full" /></TableCell>
                    </TableRow>
                  ))
                ) : challans.length > 0 ? (
                  challans.map((challan) => (
                    <TableRow key={challan.id}>
                      <TableCell className="font-medium">CH-{challan.id}</TableCell>
                      <TableCell>
                        <Link href={`/Sale/invoice/${challan.invoice.id}`} className="text-blue-600 hover:underline font-medium">
                          {challan.invoice.invoice_number}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{challan.invoice.customer.customer_name}</div>
                          <div className="text-sm text-gray-500">{challan.invoice.customer.phone_number1}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("capitalize", getStatusBadgeClasses(challan.status))}>
                          {challan.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {challan.delivery_date ? formatDateTime(challan.delivery_date) : 'Not scheduled'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/Sale/challan/${challan.id}`}>
                            <Eye className="mr-2 h-4 w-4" />
                            View & Process
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center h-24">
                      No challans found.
                    </TableCell>
                  </TableRow>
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
                {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-
                {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}
              </strong>{" "}
              of <strong>{totalCount}</strong> challans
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