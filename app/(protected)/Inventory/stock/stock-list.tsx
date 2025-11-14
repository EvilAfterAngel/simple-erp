'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Search } from 'lucide-react';
import { Stock } from '@/app/(protected)/Inventory/stock/types/stock';
import { getStocks } from './actions/stock';
import { Toaster, toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from "@/components/ui/button";
import { useDebounce } from 'use-debounce';

const ITEMS_PER_PAGE = 10;

function StockStatusBadge({ quantity, minimum_quantity }: { quantity: number; minimum_quantity: number; }) {
    let status: string;
    let variant: "default" | "secondary" | "destructive" | "outline" | null | undefined = 'default';

    if (quantity <= 0) {
        status = 'Out of Stock';
        variant = 'destructive';
    } else if (quantity < minimum_quantity) {
        status = 'Low Stock';
        variant = 'secondary';
    } else {
        status = 'In Stock';
        variant = 'outline';
    }

    return (
        <Badge variant={variant}>
            {status}
        </Badge>
    );
}

export default function StockList() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [stocks, setStocks] = useState<Stock[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    const [pagination, setPagination] = useState({
        count: 0,
        next: null as string | null,
        previous: null as string | null,
    });
    const [totalPages, setTotalPages] = useState(1);

    const currentPage = useMemo(() => Number(searchParams.get('page')) || 1, [searchParams]);
    const currentSearch = useMemo(() => searchParams.get('search') || '', [searchParams]);

    const [searchTerm, setSearchTerm] = useState(currentSearch);
    const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

    useEffect(() => {
        const fetchStocks = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const params: Record<string, string> = {
                    page_size: String(ITEMS_PER_PAGE),
                    page: currentPage.toString(),
                };

                if (currentSearch) {
                    params.search = currentSearch;
                }
                const data = await getStocks(params);
                setStocks(data.results);
                setPagination({
                    count: data.count,
                    next: data.next,
                    previous: data.previous,
                });
                setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Failed to fetch stocks';
                setError(errorMessage);
                toast.error('Failed to load stock items', { description: errorMessage });
            } finally {
                setIsLoading(false);
            }
        };

        fetchStocks();
    }, [currentPage, currentSearch]);

    useEffect(() => {
        if (debouncedSearchTerm !== currentSearch) {
            const newSearchParams = new URLSearchParams(searchParams.toString());
            
            if (debouncedSearchTerm.trim()) {
                newSearchParams.set('search', debouncedSearchTerm.trim());
            } else {
                newSearchParams.delete('search');
            }
            
            newSearchParams.set('page', '1');
            router.push(`?${newSearchParams.toString()}`, { scroll: false });
        }
    }, [debouncedSearchTerm, currentSearch, router, searchParams]);
    

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
    };

    const updatePageInUrl = useCallback((page: number) => {
        const currentParams = new URLSearchParams(searchParams.toString());
        currentParams.set('page', String(page));
        router.push(`?${currentParams.toString()}`, { scroll: false });
    }, [searchParams, router]);

    const handleNextPage = () => {
        if (currentPage < totalPages) {
            updatePageInUrl(currentPage + 1);
        }
    };
    const handlePrevPage = () => {
        if (currentPage > 1) {
            updatePageInUrl(currentPage - 1);
        }
    };
    const handlePageClick = (page: number) => {
        updatePageInUrl(page);
    };

    const handleStockTransferClick = () => {
        router.push('/Inventory/StockTransfer/create');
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
            if (currentPage <= 2) end = 4;
            if (currentPage >= totalPages - 1) start = totalPages - 3;
            if (start > 2) pages.push('...');
            for (let i = start; i <= end; i++) {
                pages.push(i);
            }
            if (end < totalPages - 1) pages.push('...');
            pages.push(totalPages);
        }
        return pages;
    };


    return (
        <div className="w-full max-w-7xl mx-auto mt-8">
            <Toaster richColors position="top-right" />

            <div className="flex items-center justify-between mb-6 gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">
                        Inventory Stock
                    </h1>
                    <p className="text-muted-foreground">
                        View and manage current stock levels across warehouses.
                    </p>
                </div>
                <Button onClick={handleStockTransferClick}>Create Stock Transfer</Button>
            </div>

            <Card className="bg-card text-card-foreground shadow-sm">
                <CardHeader>
                    <div className="flex flex-col md:flex-row gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search by Product Name, SKU, or Warehouse..."
                                className="pl-8"
                                value={searchTerm}
                                onChange={handleSearchChange}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading && stocks.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-64">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            <p className="mt-2 text-muted-foreground">
                                Loading stock items...
                            </p>
                        </div>
                    ) : error && stocks.length === 0 ? (
                        <div className="text-center h-64 flex flex-col justify-center items-center text-destructive">
                            <CardTitle className="text-destructive">
                                An Error Occurred
                            </CardTitle>
                            <CardDescription className="text-destructive/80 mt-2">
                                {error}
                            </CardDescription>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Product</TableHead>
                                    <TableHead>SKU</TableHead>
                                    <TableHead>Warehouse</TableHead>
                                    <TableHead className="text-right">On Hand</TableHead>
                                    <TableHead className="text-right">Available</TableHead>
                                    <TableHead className="text-right">Min Qty</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
                                        <TableRow key={`skeleton-${i}`}>
                                            <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-[60px] ml-auto" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-[60px] ml-auto" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-[60px] ml-auto" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : stocks.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-24 text-center">
                                            No stock items found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    stocks.map((stock) => (
                                        <TableRow key={stock.id}>
                                            <TableCell>{stock.product.product_name}</TableCell>
                                            <TableCell>{stock.product.product_sku}</TableCell>
                                            <TableCell>{stock.warehouse.warehouse_name}</TableCell>
                                            <TableCell className="text-right">{stock.quantity}</TableCell>
                                            <TableCell className="text-right">{stock.available_for_sale}</TableCell>
                                            <TableCell className="text-right">{stock.minimum_quantity}</TableCell>
                                            <TableCell>
                                                <StockStatusBadge
                                                    quantity={stock.quantity}
                                                    minimum_quantity={stock.minimum_quantity}
                                                />
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
                {totalPages > 1 && (
                    <CardFooter className="flex items-center justify-between border-t py-4">
                        <div className="text-xs text-muted-foreground">
                             Showing{" "}
                            <strong>
                                {pagination.count > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-
                                {Math.min(currentPage * ITEMS_PER_PAGE, pagination.count)}
                            </strong>{" "}
                            of <strong>{pagination.count}</strong> items
                        </div>
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious
                                        href="#"
                                        onClick={(e) => { e.preventDefault(); handlePrevPage(); }}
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