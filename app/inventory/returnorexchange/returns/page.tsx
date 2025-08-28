// File: app/inventory/returnorexchange/returns/page.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { PlusCircle, Search, Loader2, MoreHorizontal } from "lucide-react";
import { PurchaseReturn, PurchaseReturnStatus } from "../types/PRtype";
import { deletePurchaseReturn, getPurchaseReturns } from "../actions/PRactions";
import { useDebounce } from "use-debounce";

// UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric' });
};

const getStatusBadgeVariant = (status: PurchaseReturnStatus): "default" | "secondary" | "destructive" => {
  switch (status) {
    case "approved": return "default";
    case "pending_claim": return "secondary";
    case "rejected": return "destructive";
    default: return "secondary";
  }
};

// Renaming to ...Page is a common convention for page.tsx files
export default function PurchaseReturnsPage() { 
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [data, setData] = useState<{ results: PurchaseReturn[], count: number }>({ results: [], count: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const searchTerm = searchParams.get('search') || '';
  const statusFilter = (searchParams.get('status') || 'all') as PurchaseReturnStatus | 'all';
  // --- FIX: Destructure the debounced value from the hook's return array ---
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);

  const currentPage = Number(searchParams.get('page')) || 1;
  const pageSize = Number(searchParams.get('page_size')) || 10;
  const totalPages = Math.ceil(data.count / pageSize);

  const createQueryString = useCallback((params: Record<string, string | number | null>) => {
    const newSearchParams = new URLSearchParams(searchParams?.toString());
    for (const [key, value] of Object.entries(params)) {
        // Reset page to 1 when search or filter changes
        if (key === 'search' || key === 'status') {
            newSearchParams.set('page', '1');
        }
        if (value === null || value === '') {
            newSearchParams.delete(key);
        } else {
            newSearchParams.set(key, String(value));
        }
    }
    return newSearchParams.toString();
  }, [searchParams]);

  // --- REFINEMENT: Use the debounced value in the dependency array ---
  // This ensures the fetch only runs after the user stops typing.
  const fetchReturns = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Pass the debounced term to the action
      const response = await getPurchaseReturns(currentPage, pageSize, debouncedSearchTerm, statusFilter);
      setData({ results: response.results || [], count: response.count || 0 });
    } catch (err: any) {
      setError(err.message || "Failed to load Purchase Returns.");
      toast.error("Failed to load data", { description: err.message });
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, debouncedSearchTerm, statusFilter]);

  useEffect(() => {
    fetchReturns();
  }, [fetchReturns]);

  const handleDelete = useCallback(async (id: number) => {
    if (!confirm(`Are you sure you want to delete Purchase Return #${id}? This cannot be undone.`)) return;
    try {
      await deletePurchaseReturn(id);
      toast.success(`Purchase Return #${id} has been deleted.`);
      fetchReturns();
    } catch (err: any) {
      toast.error(`Failed to delete Purchase Return #${id}.`, { description: err.message });
    }
  }, [fetchReturns]);

  return (
    <>
      <Toaster />
      <div className="flex items-center justify-end mb-4">
        <Button asChild>
          <Link href="/inventory/returnorexchange/returns/create">
            <PlusCircle className="mr-2 h-4 w-4" />
            Create Return Claim
          </Link>
        </Button>
      </div>
      <Card className="shadow-sm">
        <CardHeader>
            <CardTitle>Purchase Returns</CardTitle>
            <CardDescription>Manage and track claims for items returned to suppliers.</CardDescription>
            <div className="flex items-center gap-4 mt-4">
                <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by PO# or Supplier Name..."
                        className="pl-8"
                        defaultValue={searchTerm} // Use defaultValue to avoid controlled/uncontrolled warnings
                        onChange={(e) => {
                            const newQuery = createQueryString({ search: e.target.value });
                            router.push(`${pathname}?${newQuery}`);
                        }}
                    />
                </div>
                <Select
                    value={statusFilter}
                    onValueChange={(value) => {
                        const newQuery = createQueryString({ status: value === 'all' ? null : value });
                        router.push(`${pathname}?${newQuery}`);
                    }}
                >
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="pending_claim">Pending Claim</SelectItem>
                        <SelectItem value="approved">Approved</SelectItem>
                        <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                </Select>
            </div>
        </CardHeader>
        <CardContent>
          {isLoading && data.results.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" /><p className="mt-2 text-muted-foreground">Loading returns...</p>
            </div>
          ) : error ? (
            <div className="text-center h-64 flex flex-col justify-center items-center">
                <CardTitle className="text-destructive">An Error Occurred</CardTitle><CardDescription className="text-destructive/80 mt-2">{error}</CardDescription>
            </div>
          ) : (
            <>
                <Table>
                <TableHeader>
                    <TableRow><TableHead>Return ID</TableHead><TableHead>PO Number</TableHead><TableHead>Supplier</TableHead><TableHead>Return Date</TableHead><TableHead className="text-center">Status</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow>
                </TableHeader>
                <TableBody>
                    {data.results.length > 0 ? (
                    data.results.map((pr) => (
                        <TableRow key={pr.id}>
                        <TableCell className="font-medium"><Link href={`/inventory/returnorexchange/returns/${pr.id}`} className="hover:underline text-blue-600 dark:text-blue-400">#{pr.id}</Link></TableCell>
                        <TableCell>{pr.order_number}</TableCell>
                        <TableCell>{pr.supplier_name}</TableCell>
                        <TableCell>{formatDate(pr.return_date)}</TableCell>
                        <TableCell className="text-center"><Badge variant={getStatusBadgeVariant(pr.status)} className="capitalize">{pr.status.replace(/_/g, " ")}</Badge></TableCell>
                        <TableCell className="text-right">
                            <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Actions</DropdownMenuLabel><DropdownMenuItem asChild><Link href={`/inventory/returnorexchange/returns/${pr.id}`}>View Details</Link></DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDelete(pr.id)}>Delete Claim</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
                        </TableCell>
                        </TableRow>
                    ))
                    ) : (
                    <TableRow><TableCell colSpan={6} className="h-24 text-center">No Purchase Returns found.</TableCell></TableRow>
                    )}
                </TableBody>
                </Table>
                {totalPages > 1 && (
                <div className="p-4"><Pagination><PaginationContent><PaginationItem><PaginationPrevious href={`${pathname}?${createQueryString({ page: currentPage > 1 ? currentPage - 1 : 1 })}`} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} /></PaginationItem>{[...Array(totalPages)].map((_, i) => (<PaginationItem key={i}><PaginationLink href={`${pathname}?${createQueryString({ page: i + 1 })}`} isActive={currentPage === i + 1}>{i + 1}</PaginationLink></PaginationItem>))}<PaginationItem><PaginationNext href={`${pathname}?${createQueryString({ page: currentPage < totalPages ? currentPage + 1 : totalPages })}`} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} /></PaginationItem></PaginationContent></Pagination></div >
                )}
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
}