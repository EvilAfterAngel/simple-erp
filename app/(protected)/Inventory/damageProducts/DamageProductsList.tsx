//app\(protected)\Inventory\damageProducts\DamageProductsList.tsx
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { MoreHorizontal, Search, Loader2, ArrowUpDown, ShieldX } from "lucide-react";
import * as DamagedProductApi from './actions/DamageProductsactions';
import { Toaster, toast } from "sonner";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from '@/components/ui/input';
import { formatDate } from '@/lib/utils/utils';
import { useDebounce } from 'use-debounce';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { DamagedProduct } from './types/DamageProductsTypes';
import CreateDamagedProductForm from './CreateDamagedProductForm';
import { useAuth } from "@/context/AuthContext";
import { Can } from '@/components/Can';

const ITEMS_PER_PAGE = 10;

export default function DamagedProductsListPage({ params }: { params: { slug: string[] } }) {
    const [damagedProducts, setDamagedProducts] = useState<DamagedProduct[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { can, user, loading: isUserLoading } = useAuth();

    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [ordering, setOrdering] = useState<string>('');
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

    const isCreatePage = params.slug && params.slug[0] === 'create';

    const fetchDamagedProducts = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const searchParams = new URLSearchParams();
            searchParams.set('page', String(currentPage));
            searchParams.set('page_size', String(ITEMS_PER_PAGE));
            if (debouncedSearchTerm) searchParams.set('search', debouncedSearchTerm);
            if (ordering) searchParams.set('ordering', ordering);

            const data = await DamagedProductApi.getDamagedProducts(searchParams);
            setDamagedProducts(data.results);
            setTotalCount(data.count);
            setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "An unknown error occurred";
            console.error("Failed to fetch damaged products:", err);
            setError("Failed to load Damaged Products. Please try refreshing the page.");
            toast.error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, [currentPage, debouncedSearchTerm, ordering]);

    useEffect(() => {
        if (!isCreatePage && !isUserLoading) {
            fetchDamagedProducts();
        } else if (isCreatePage) {
            setIsLoading(false);
        }
    }, [fetchDamagedProducts, isCreatePage, isUserLoading]);

    useEffect(() => {
        if (currentPage !== 1) {
            setCurrentPage(1);
        }
    }, [debouncedSearchTerm, ordering]);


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

    const handleSoftDelete = async (id: number) => {
        if (!confirm('Are you sure you want to soft delete this damaged product record? This will return the stock to inventory.')) {
            return;
        }

        try {
            await DamagedProductApi.softDeleteDamagedProduct(id);
            toast.success('Damaged product record soft deleted successfully');
            fetchDamagedProducts(); // Refresh the list
        } catch (error) {
            toast.error('Failed to soft delete record');
            console.error(error);
        }
    }

    const handleRestore = async (id: number) => {
        if (!confirm('Are you sure you want to restore this damaged product record? This will deduct the stock again.')) {
            return;
        }

        try {
            await DamagedProductApi.restoreDamagedProduct(id);
            toast.success('Damaged product record restored successfully');
            fetchDamagedProducts(); // Refresh the list
        } catch (error: any) {
            toast.error('Failed to restore record', {
                description: error?.message
            });
            console.error(error);
        }
    }

    if (isUserLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    // Check 'view' permission
    if (!can('view')) {
        return (
            <div className="w-full max-w-7xl mx-auto mt-8 text-center">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-red-600" />
                        <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                        <p className="text-red-600">You do not have permission to view damaged products.</p>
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

            {isCreatePage ? (
                // Check 'add' permission for create page
                can('add') ? <CreateDamagedProductForm /> : (
                    <div className="text-center py-8">
                        <ShieldX className="h-12 w-12 text-red-600 mx-auto mb-4" />
                        <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                        <p className="text-red-600">You do not have permission to create damaged product records.</p>
                        <Link href="/Inventory/damageProducts">
                            <Button variant="outline" className="mt-4">Back to List</Button>
                        </Link>
                    </div>
                )
            ) : (
                <>
                    <div className="flex items-center justify-between mb-6 gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-foreground">Damaged Products</h1>
                            <p className="text-muted-foreground">Manage records of damaged products.</p>
                        </div>
                        {/* Create button - requires 'add' permission */}
                        <Can perform="add">
                            <Link href="/Inventory/damageProducts/create" passHref>
                                <Button>Create</Button>
                            </Link>
                        </Can>
                    </div>

                    <Card className="bg-card text-card-foreground shadow-sm">
                        <CardHeader>
                            <CardTitle>Damaged Product Records ({totalCount})</CardTitle>
                            <div className="relative flex-1 mt-4">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search by Product ID, Reason..."
                                    className="pl-8"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </CardHeader>
                        <CardContent>
                            {isLoading ? (
                                <div className="flex flex-col items-center justify-center h-64">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                    <p className="mt-2 text-muted-foreground">Loading damaged products...</p>
                                </div>
                            ) : error ? (
                                <div className="text-center h-64 flex flex-col justify-center items-center text-destructive">
                                    <h3 className="text-lg font-semibold text-destructive">An Error Occurred</h3>
                                    <p className="text-destructive/80 mt-2">{error}</p>
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Product</TableHead>
                                            <TableHead>Quantity</TableHead>
                                            <TableHead>Reason</TableHead>
                                            <TableHead>
                                                <Button variant="ghost" className='p-0' onClick={() => setOrdering(ordering === 'date_occurred' ? '-date_occurred' : 'date_occurred')}>
                                                    Date Occurred <ArrowUpDown className="ml-2 h-4 w-4" />
                                                </Button>
                                            </TableHead>
                                            <TableHead>Warehouse</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Created By</TableHead>
                                            <TableHead><span className="sr-only">Actions</span></TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {damagedProducts.length > 0 ? (
                                            damagedProducts.map((product) => (
                                                <TableRow key={product.id} className={!product.is_active ? "opacity-60 bg-muted/30" : ""}>
                                                    <TableCell className="font-medium">
                                                        <div>
                                                            <p>{product.product_name || `ID: ${product.product}`}</p>
                                                            {product.product_name && (
                                                                <p className="text-xs text-muted-foreground">ID: {product.product}</p>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>{product.quantity}</TableCell>
                                                    <TableCell className="max-w-xs truncate">{product.reason}</TableCell>
                                                    <TableCell>{formatDate(product.date_occurred)}</TableCell>
                                                    <TableCell>{product.warehouse_name || product.warehouse || 'N/A'}</TableCell>
                                                    <TableCell>
                                                        {product.is_active ? (
                                                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                                Active
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                                                Deleted
                                                            </span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        {product.created_by_email || `ID: ${product.created_by}`}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end">
                                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>

                                                                {/* View Details - requires 'view' permission */}
                                                                <Can perform="view">
                                                                    <DropdownMenuItem asChild>
                                                                        <Link href={`/Inventory/damageProducts/${product.id}`}>View Details</Link>
                                                                    </DropdownMenuItem>
                                                                </Can>

                                                                {/* Edit - requires 'edit' permission AND active record */}
                                                                <Can perform="edit">
                                                                    {product.is_active && (
                                                                        <DropdownMenuItem asChild>
                                                                            <Link href={`/Inventory/damageProducts/${product.id}/edit`}>Edit</Link>
                                                                        </DropdownMenuItem>
                                                                    )}
                                                                </Can>

                                                                {/* Delete/Restore - requires 'delete' permission */}
                                                                <Can perform="delete">
                                                                    {product.is_active ? (
                                                                        <DropdownMenuItem
                                                                            className="text-destructive"
                                                                            onClick={() => handleSoftDelete(product.id)}
                                                                        >
                                                                            Soft Delete
                                                                        </DropdownMenuItem>
                                                                    ) : (
                                                                        <DropdownMenuItem
                                                                            className="text-green-600"
                                                                            onClick={() => handleRestore(product.id)}
                                                                        >
                                                                            Restore
                                                                        </DropdownMenuItem>
                                                                    )}
                                                                </Can>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={8} className="h-24 text-center">
                                                    No damaged products found.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                        {totalPages > 1 && (
                            <CardFooter className="flex items-center justify-between border-t py-4">
                                <div className="text-xs text-muted-foreground">
                                    Showing <strong>{(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> records
                                </div>
                                <Pagination>
                                    <PaginationContent>
                                        <PaginationItem>
                                            <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); if (currentPage > 1) setCurrentPage(p => p - 1); }} aria-disabled={currentPage === 1} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} />
                                        </PaginationItem>
                                        {generatePageNumbers().map((page, index) => (
                                            <PaginationItem key={index}>
                                                {page === '...' ? (
                                                    <span className="px-4 py-2">...</span>
                                                ) : (
                                                    <PaginationLink href="#" isActive={currentPage === page} onClick={(e) => { e.preventDefault(); setCurrentPage(page as number); }}>{page}</PaginationLink>
                                                )}
                                            </PaginationItem>
                                        ))}
                                        <PaginationItem>
                                            <PaginationNext href="#" onClick={(e) => { e.preventDefault(); if (currentPage < totalPages) setCurrentPage(p => p + 1); }} aria-disabled={currentPage === totalPages} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} />
                                        </PaginationItem>
                                    </PaginationContent>
                                </Pagination>
                            </CardFooter>
                        )}
                    </Card>
                </>
            )}
        </div>
    );
}