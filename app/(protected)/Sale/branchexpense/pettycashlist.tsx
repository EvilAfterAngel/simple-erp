// Your PettyCashList component file

'use client';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { PettyCash, PettyCashListQueryParams } from "./types/pettyCashAccountTypes";
import { getPettyCashAccounts } from "./actions/pettyCashAccount";
import { useEffect, useState, useCallback } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@/lib/utils/utils";
import { useDebounce } from "use-debounce";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";


const ITEMS_PER_PAGE = 10;

export default function PettyCashList() {
    const [pettyCashAccounts, setPettyCashAccounts] = useState<PettyCash[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    // State for pagination and search
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm] = useDebounce(searchTerm, 500);

    const fetchPettyAccounts = useCallback(async (page: number, search: string) => {
        setIsLoading(true);
        setError(null);
        try {
            const queryParams: PettyCashListQueryParams = {
                page,
                page_size: ITEMS_PER_PAGE,
                search: search || undefined,
            };
            const paginatedData = await getPettyCashAccounts(queryParams);
            
            setPettyCashAccounts(paginatedData.results || []);
            setTotalCount(paginatedData.count);
            setTotalPages(Math.ceil(paginatedData.count / ITEMS_PER_PAGE));

        } catch (e: unknown) {
            const errorMessage = e instanceof Error ? e.message : "Failed to load petty cash funds.";
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPettyAccounts(currentPage, debouncedSearchTerm);
    }, [currentPage, debouncedSearchTerm, fetchPettyAccounts]);
    
    useEffect(() => {
        if (currentPage !== 1) {
            setCurrentPage(1);
        }
    }, [debouncedSearchTerm]);

    const generatePageNumbers = () => {
        const pages: (number | string)[] = [];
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

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

    return (
        <Card className="border rounded-lg overflow-hidden max-w-2xl mx-auto">
            <CardHeader className="bg-muted/50">
                <CardTitle className="text-lg font-semibold">
                    Petty Cash Accounts ({totalCount})
                </CardTitle>
                <div className="relative pt-2">
                    <Search className="absolute left-2.5 top-4 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by branch name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-8"
                    />
                </div>
            </CardHeader>
            <CardContent className="p-0">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[50px]">No.</TableHead>
                                <TableHead className="min-w-[150px]">Branch Name</TableHead>
                                <TableHead className="text-right w-[120px]">Balance</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array.from({ length: 5 }).map((_, index) => (
                                    <TableRow key={index}>
                                        <TableCell><Skeleton className="h-4 w-6" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                        <TableCell className="text-right"><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                                    </TableRow>
                                ))
                            ) : error ? (
                                <TableRow>
                                    <TableCell colSpan={3} className="py-8 text-center text-red-500">{error}</TableCell>
                                </TableRow>
                            ) : pettyCashAccounts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={3} className="py-8 text-center text-muted-foreground">
                                        {searchTerm ? "No accounts match your search." : "No petty cash accounts found."}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                pettyCashAccounts.map((fund, index) => (
                                    <TableRow key={fund.id} className="hover:bg-muted/50">
                                        <TableCell className="font-medium">{startIndex + index + 1}</TableCell>
                                        <TableCell className="py-2 cursor-pointer text-blue-600 hover:underline" onClick={() => router.push(`/Sale/branchexpense/${fund.id}`)}>
                                            {fund.branch_name}
                                        </TableCell>
                                        <TableCell className="text-right py-2 font-medium">{formatCurrency(Number(fund.balance))}</TableCell>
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
                            {totalCount > 0 ? startIndex + 1 : 0}-
                            {Math.min(startIndex + ITEMS_PER_PAGE, totalCount)}
                        </strong>{" "}
                        of <strong>{totalCount}</strong> accounts
                    </div>
                    <Pagination>
                        <PaginationContent>
                            <PaginationItem><PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePreviousPage(); }} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} /></PaginationItem>
                            {generatePageNumbers().map((page, index) => (
                                <PaginationItem key={index}>
                                    {page === '...' ? <span className="px-4 py-2">...</span> : <PaginationLink href="#" isActive={currentPage === page} onClick={(e) => { e.preventDefault(); handlePageClick(page as number); }}>{page}</PaginationLink>}
                                </PaginationItem>
                            ))}
                            <PaginationItem><PaginationNext href="#" onClick={(e) => { e.preventDefault(); handleNextPage(); }} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} /></PaginationItem>
                        </PaginationContent>
                    </Pagination>
                </CardFooter>
            )}
        </Card>
    );
}