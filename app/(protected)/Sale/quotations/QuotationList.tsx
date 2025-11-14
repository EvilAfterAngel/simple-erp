"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Toaster, toast } from "sonner";
import { MoreHorizontal, Eye, Trash2, PlusCircle, Search, ArrowUpDown, ThumbsUp, XCircle, FileCheck2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { getQuotations, deleteQuotation, convertQuotationToInvoice, approveQuotation, rejectQuotation } from "./actions/quotationActions";
import { Quotation, QuotationStatus } from "./types/quotationType";
import { formatCurrency, formatDate } from "@/lib/utils/utils";
import { useDebounce } from "use-debounce";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationNext, PaginationLink } from "@/components/ui/pagination";


const ITEMS_PER_PAGE = 10;

const getStatusColor = (status: QuotationStatus | 'EXPIRED') => {
  switch (status) {
    case "APPROVED":
      return "bg-green-100 text-green-800 border-green-200";
    case "PENDING":
    case "DRAFT":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "CONVERTED":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "REJECTED":
    case "EXPIRED":
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

const TableRowSkeleton = () => (
  <TableRow>
    <TableCell><Skeleton className="h-5 w-8 mx-auto" /></TableCell>
    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
    <TableCell><Skeleton className="h-5 w-28" /></TableCell>
    <TableCell><Skeleton className="h-5 w-28" /></TableCell>
    <TableCell><Skeleton className="h-7 w-24 rounded-full" /></TableCell>
    <TableCell className="text-right"><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
    <TableCell className="text-center"><Skeleton className="h-8 w-8 rounded-full mx-auto" /></TableCell>
  </TableRow>
);

const QuotationListSkeleton = () => (
    <div className="w-full max-w-7xl mx-auto mt-8 animate-pulse p-6">
        <div className="flex items-center justify-between mb-6">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-10 w-36" />
        </div>
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-10 w-full mt-4" />
            </CardHeader>
            <CardContent className="p-0">
                 <Table>
                    <TableHeader>
                        <TableRow>
                            {[...Array(8)].map((_, i) => <TableHead key={i}><Skeleton className="h-6 w-full" /></TableHead>)}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {[...Array(ITEMS_PER_PAGE)].map((_, i) => <TableRowSkeleton key={i} />)}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    </div>
);

const QuotationList: React.FC = () => {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [ordering, setOrdering] = useState<string>('-date_issued');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm] = useDebounce(searchTerm, 300);
  const router = useRouter();

  // State for the rejection dialog
  const [rejectionReason, setRejectionReason] = useState("");

  const fetchQuotations = useCallback(async (page: number, order: string, search: string) => {
    setIsLoading(true);
    try {
      const queryParams: { [key: string]: string | number } = {
        page: page,
        page_size: ITEMS_PER_PAGE,
      };

      if (order) queryParams.ordering = order;
      if (search) queryParams.search = search;

      const response = await getQuotations(queryParams);
      setQuotations(response.results);
      setTotalCount(response.count);
      setTotalPages(Math.ceil(response.count / ITEMS_PER_PAGE));
    } catch (error) {
      toast.error(`Failed to fetch quotations: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQuotations(currentPage, ordering, debouncedSearchTerm);
  }, [currentPage, ordering, debouncedSearchTerm, fetchQuotations]);

  const toggleSortOrder = (field: string) => {
    setOrdering(ordering === field ? `-${field}` : field);
    setCurrentPage(1); // Reset to first page on sort change
  };

  const handleDeleteQuotation = async (id: number) => {
    const toastId = toast.loading("Deleting quotation...");
    try {
      await deleteQuotation(id);
      toast.success("Quotation deleted successfully.", { id: toastId });
      fetchQuotations(currentPage, ordering, debouncedSearchTerm);
    } catch (error: any) {
      toast.error("Failed to delete quotation.", { id: toastId, description: error.message });
    }
  };
  
  const handleApproveQuotation = async (id: number, number: string) => {
    const toastId = toast.loading(`Approving Quotation #${number}...`);
    try {
        await approveQuotation(id);
        toast.success(`Quotation #${number} approved successfully.`, { id: toastId });
        fetchQuotations(currentPage, ordering, debouncedSearchTerm);
    } catch (error: any) {
        toast.error(`Failed to approve quotation.`, { id: toastId, description: error.message });
    }
  };

  const handleRejectQuotation = async (id: number, number: string) => {
    if (!rejectionReason.trim()) {
        toast.error("Rejection reason cannot be empty.");
        return;
    }
    const toastId = toast.loading(`Rejecting Quotation #${number}...`);
    try {
        await rejectQuotation(id, rejectionReason);
        toast.success(`Quotation #${number} has been rejected.`, { id: toastId });
        setRejectionReason("");
        fetchQuotations(currentPage, ordering, debouncedSearchTerm);
        // Dialog will close automatically if this function is called from AlertDialogAction's onClick
    } catch (error: any) {
        toast.error(`Failed to reject quotation.`, { id: toastId, description: error.message });
    }
  };

  const handleConvertToInvoice = async (id: number, number: string) => {
    const toastId = toast.loading(`Converting Quotation #${number} to Invoice...`);
    try {
        const newInvoice = await convertQuotationToInvoice(id);
        toast.success(`Successfully converted to Invoice #${newInvoice.invoice_number}`, { 
            id: toastId,
            action: {
                label: 'View Invoice',
                onClick: () => router.push(`/Sale/invoice/${newInvoice.id}`),
            },
        });
        fetchQuotations(currentPage, ordering, debouncedSearchTerm);
    } catch (error: any) {
        toast.error(`Failed to convert quotation.`, { id: toastId, description: error.message });
    }
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
        setCurrentPage(page);
    }
  };

  if (isLoading && quotations.length === 0) {
    return <QuotationListSkeleton />;
  }

  return (
    <div className="w-full max-w-7xl mx-auto mt-8 p-6">
      <Toaster richColors position="top-right" />
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Quotations</h1>
        <Link href="/Sale/quotations/create">
            <Button><PlusCircle className="mr-2 h-4 w-4" /> New Quotation</Button>
        </Link>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Quotation List ({totalCount})</CardTitle>
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              placeholder="Search by number, customer, status..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SL#</TableHead>
                <TableHead>
                    <Button variant="ghost" onClick={() => toggleSortOrder('quotation_number')}>
                        Quotation #<ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                </TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>
                    <Button variant="ghost" onClick={() => toggleSortOrder('date_issued')}>
                        Date Issued<ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                </TableHead>
                <TableHead>Valid Until</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total Value</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                  [...Array(ITEMS_PER_PAGE)].map((_, i) => <TableRowSkeleton key={i} />)
              ) : quotations.length > 0 ? (
                quotations.map((quotation, index) => {
                    // Client-side check to display 'EXPIRED' status if the valid_until date has passed
                    // and the quotation is not already in a final state.
                    const isExpired = new Date(quotation.valid_until) < new Date() && !['CONVERTED', 'REJECTED', 'EXPIRED'].includes(quotation.status);
                    const displayStatus = isExpired ? 'EXPIRED' : quotation.status;

                    return (
                    <TableRow key={quotation.id}>
                        <TableCell>{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}</TableCell>
                        <TableCell>
                            <Link href={`/Sale/quotations/${quotation.id}`} className="hover:underline font-medium text-blue-600">
                                {quotation.quotation_number}
                            </Link>
                        </TableCell>
                        <TableCell>{quotation.customer.customer_name}</TableCell>
                        <TableCell>{formatDate(quotation.date_issued)}</TableCell>
                        <TableCell>{formatDate(quotation.valid_until)}</TableCell>
                        <TableCell>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium border capitalize ${getStatusColor(displayStatus)}`}>
                            {displayStatus.replace(/_/g, ' ').toLowerCase()}
                        </span>
                        </TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(parseFloat(quotation.total_amount))}</TableCell>
                        <TableCell className="text-center">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem asChild><Link href={`/Sale/quotations/${quotation.id}`}><Eye className="mr-2 h-4 w-4" />View Details</Link></DropdownMenuItem>
                                <DropdownMenuSeparator />
                                
                                {quotation.status === 'DRAFT' && !isExpired && (
                                    <DropdownMenuItem onSelect={() => handleApproveQuotation(quotation.id, quotation.quotation_number)} className="text-blue-600 focus:text-blue-600">
                                        <ThumbsUp className="mr-2 h-4 w-4" /><span>Approve</span>
                                    </DropdownMenuItem>
                                )}
                                
                                {quotation.status === 'APPROVED' && !isExpired && (
                                    <DropdownMenuItem onSelect={() => handleConvertToInvoice(quotation.id, quotation.quotation_number)} className="text-green-600 focus:text-green-600">
                                        <FileCheck2 className="mr-2 h-4 w-4" /><span>Convert to Invoice</span>
                                    </DropdownMenuItem>
                                )}

                                {['DRAFT', 'APPROVED'].includes(quotation.status) && !isExpired && (
                                    <AlertDialog onOpenChange={(open) => !open && setRejectionReason('')}>
                                        <AlertDialogTrigger asChild>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-orange-600 focus:text-orange-600">
                                                <XCircle className="mr-2 h-4 w-4" />Reject
                                            </DropdownMenuItem>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Reject Quotation #{quotation.quotation_number}?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    Please provide a reason for rejecting this quotation. This action cannot be undone.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <Textarea 
                                                placeholder="Enter reason here..." 
                                                value={rejectionReason}
                                                onChange={(e) => setRejectionReason(e.target.value)}
                                            />
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleRejectQuotation(quotation.id, quotation.quotation_number)} className="bg-orange-600 hover:bg-orange-700">Confirm Reject</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                )}
                                
                                {quotation.status !== 'CONVERTED' && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild><DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-600 focus:text-red-600"><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem></AlertDialogTrigger>
                                        <AlertDialogContent>
                                        <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This will permanently delete quotation <strong>{quotation.quotation_number}</strong>.</AlertDialogDescription></AlertDialogHeader>
                                        <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteQuotation(quotation.id)} className="bg-red-600 hover:bg-red-700">Confirm Delete</AlertDialogAction></AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                  </>
                                )}

                            </DropdownMenuContent>
                        </DropdownMenu>
                        </TableCell>
                    </TableRow>
                    )
                })
              ) : (
                <TableRow><TableCell colSpan={8} className="h-24 text-center">No quotations found.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        {totalPages > 1 && (
            <CardFooter className="flex justify-center pt-4">
                <Pagination>
                    <PaginationContent>
                        <PaginationItem>
                            <PaginationPrevious 
                                href="#" 
                                onClick={(e) => { e.preventDefault(); currentPage > 1 && handlePageChange(currentPage - 1); }} 
                                className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                            />
                        </PaginationItem>
                        {[...Array(totalPages)].map((_, i) => (
                             <PaginationItem key={i}>
                                <PaginationLink href="#" onClick={(e) => { e.preventDefault(); handlePageChange(i + 1); }} isActive={currentPage === i + 1}>
                                    {i + 1}
                                </PaginationLink>
                            </PaginationItem>
                        ))}
                        <PaginationItem>
                            <PaginationNext 
                                href="#" 
                                onClick={(e) => { e.preventDefault(); currentPage < totalPages && handlePageChange(currentPage + 1); }} 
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
};

export default QuotationList;