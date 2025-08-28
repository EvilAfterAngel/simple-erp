'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Search } from 'lucide-react';
import { Stock } from '@/app/inventory/stock/types/stock';
import { getStocks } from './actions/stock';
import { Toaster, toast } from 'sonner';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationPrevious,
    PaginationNext,
} from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from "@/components/ui/button";

function StockStatusBadge({ quantity, minQuantity, available }: { quantity: number; minQuantity: number; available: number }) {
    let status: string = '';
    let variant: "default" | "secondary" | "destructive" | "outline" | null | undefined = 'default';

    if (available < minQuantity) {
        status = 'Low Available';
        variant = 'destructive';
    }
    else if (quantity <= 0) {
        status = 'Out of Stock';
        variant = 'destructive';
    } else if (quantity < minQuantity) {
        status = 'Low Stock';
        variant = 'secondary';
    } else if (available >= minQuantity + 5) {
        status = 'In Stock';
        variant = 'outline';
    } else {
        status = 'In Stock';
        variant = 'default';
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
    const [filteredStocks, setFilteredStocks] = useState<Stock[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [pagination, setPagination] = useState({
        count: 0,
        next: null as string | null,
        previous: null as string | null,
    });

    const currentPage = useMemo(() => Number(searchParams.get('page')) || 1, [searchParams]);
    const currentSearchTerm = useMemo(() => searchParams.get('search') || '', [searchParams]);

    const fetchStocks = useCallback(async (
        page: number = 1,
        search: string = ''
    ) => {
        setIsLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            if (search) params.set('search', search);
            if (page && page > 1) params.set('page', page.toString());

            const data = await getStocks(params);
            setStocks(data.results);
            setFilteredStocks(data.results);
            setPagination({
                count: data.count,
                next: data.next,
                previous: data.previous,
            });
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to fetch stocks';
            setError(errorMessage);
            toast.error('Failed to load stock items', { description: errorMessage });
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        setSearchTerm(currentSearchTerm);
        fetchStocks(currentPage, currentSearchTerm);
    }, [currentPage, currentSearchTerm, fetchStocks]);


    useEffect(() => {
        if (searchTerm.trim() === "") {
            setFilteredStocks(stocks);
            return;
        }

        const lowerCaseSearchTerm = searchTerm.toLowerCase();
        const filtered = stocks.filter((stock) => {
            return (
                stock.product.product_name.toLowerCase().includes(lowerCaseSearchTerm) ||
                stock.product.product_sku.toLowerCase().includes(lowerCaseSearchTerm) ||
                stock.warehouse.warehouse_name.toLowerCase().includes(lowerCaseSearchTerm)
            );
        });

        setFilteredStocks(filtered);
    }, [searchTerm, stocks]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const newSearchParams = new URLSearchParams(searchParams.toString());
        if (searchTerm) {
            newSearchParams.set('search', searchTerm);
        } else {
            newSearchParams.delete('search');
        }
        newSearchParams.delete('page');
        router.push(`?${newSearchParams.toString()}`);
    };

    const updatePageInUrl = useCallback((pageUrl: string | null) => {
        if (pageUrl) {
            const url = new URL(pageUrl);
            const pageParam = url.searchParams.get('page');
            const currentParams = new URLSearchParams(searchParams.toString());
            if (pageParam) {
                currentParams.set('page', pageParam);
            } else {
                currentParams.delete('page');
            }
            router.push(`?${currentParams.toString()}`);
        }
    }, [searchParams, router]);

    const handleNextPage = () => updatePageInUrl(pagination.next);
    const handlePrevPage = () => updatePageInUrl(pagination.previous);

    const handleStockTransferClick = () => {
        router.push('/inventory/StockTransfer');
    };


    return (
        <div className="w-full max-w-7xl mx-auto mt-8">
            <Toaster richColors position="top-right" />

            <div className="flex items-center justify-between mb-6 gap-4">
                <div>
                    <div className="flex items-center justify-between">
                    <h1 className="text-3xl font-bold text-foreground">
                        Inventory Stock
                    </h1>
                </div>
                    <p className="text-muted-foreground">
                        View and manage current stock levels across warehouses.
                    </p>
                    <Button onClick={handleStockTransferClick}>Stock Transfer</Button>
                </div>
            </div>

            <Card className="bg-card text-card-foreground shadow-sm">
                <CardHeader>
                    <div className="flex flex-col md:flex-row gap-2">
                        <form onSubmit={handleSearchSubmit} className="relative flex-1">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search products or warehouses..."
                                className="pl-8"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            <button type="submit" className="sr-only">Search</button>
                        </form>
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
                                {isLoading && stocks.length > 0 ? (
                                    Array.from({ length: stocks.length }).map((_, i) => (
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
                                ) : filteredStocks.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-24 text-center">
                                            No stock items found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredStocks.map((stock) => (
                                        <TableRow
                                            key={stock.id}
                                        >
                                            <TableCell>{stock.product.product_name}</TableCell>
                                            <TableCell>{stock.product.product_sku}</TableCell>
                                            <TableCell>{stock.warehouse.warehouse_name}</TableCell>
                                            <TableCell className="text-right">{stock.quantity}</TableCell>
                                            <TableCell className="text-right">{stock.available_for_sale}</TableCell>
                                            <TableCell className="text-right">{stock.minimum_quantity}</TableCell>
                                            <TableCell>
                                                <StockStatusBadge
                                                    quantity={stock.quantity}
                                                    minQuantity={stock.minimum_quantity}
                                                    available={stock.available_for_sale}
                                                />
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    )}

                    {!isLoading && stocks.length > 0 && (
                        <div className="mt-4 flex justify-between items-center">
                            <div className="text-sm text-gray-600">
                                Showing {filteredStocks.length} of {pagination.count} items
                            </div>
                            <Pagination>
                                <PaginationContent>
                                    <PaginationItem>
                                        <PaginationPrevious
                                            onClick={handlePrevPage}
                                            className={!pagination.previous ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}
                                        />
                                    </PaginationItem>
                                    <PaginationItem>
                                        <PaginationNext
                                            onClick={handleNextPage}
                                            className={!pagination.next ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}
                                        />
                                    </PaginationItem>
                                </PaginationContent>
                            </Pagination>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}