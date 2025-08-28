"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MoreHorizontal, Search, Loader2 } from "lucide-react";
import * as DamagedProductApi from './actions/DamageProductsactions';
import * as T from './types/DamageProductsTypes';
import { Toaster, toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from '@/components/ui/input';
import CreateDamagedProductForm from './CreateDamagedProductForm';

// --- Helper Functions ---
const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
};

// --- Main Component Definition ---
export default function DamagedProductsPage() {
    const [damagedProducts, setDamagedProducts] = useState<T.DamagedProduct[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const pathname = usePathname();
    const isCreatePage = pathname === '/inventory/damageProducts/';

    const fetchDamagedProducts = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await DamagedProductApi.getAllDamagedProducts();
            setDamagedProducts(data);
        } catch (err) {
            console.error("Failed to fetch damaged products:", err);
            setError("Failed to load Damaged Products. Please try refreshing the page.");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!isCreatePage) {
            fetchDamagedProducts();
        }
    }, [fetchDamagedProducts, isCreatePage]);

    const filteredDamagedProducts = useMemo(() => {
        return damagedProducts.filter(product => {
            const matchesSearch = searchTerm === '' ||
                product.product.toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
                product.reason.toLowerCase().includes(searchTerm.toLowerCase());

            return matchesSearch;
        });
    }, [damagedProducts, searchTerm]);

    return (
        <div className="w-full max-w-7xl mx-auto mt-8">
            <Toaster richColors position="top-right" />

            {isCreatePage ? (
                <CreateDamagedProductForm />
            ) : (
                <>
                    <div className="flex items-center justify-between mb-6 gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-foreground">Damaged Products</h1>
                            <p className="text-muted-foreground">Manage records of damaged products.</p>
                        </div>
                        <Link href="/inventory/damageProducts/create" className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2">
                            Create
                        </Link>
                    </div>

                    <Card className="bg-card text-card-foreground shadow-sm">
                        <CardHeader>
                            <div className="flex flex-col md:flex-row gap-2">
                                <div className="relative flex-1">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search by Product or Reason..."
                                        className="pl-8"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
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
                                    <CardTitle className="text-destructive">An Error Occurred</CardTitle>
                                    <CardDescription className="text-destructive/80 mt-2">{error}</CardDescription>
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Product ID</TableHead>
                                            <TableHead>Quantity</TableHead>
                                            <TableHead>Reason</TableHead>
                                            <TableHead>Date Occurred</TableHead>
                                            <TableHead>Warehouse</TableHead>
                                            <TableHead><span className="sr-only">Actions</span></TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredDamagedProducts.length > 0 ? (
                                            filteredDamagedProducts.map((product) => (
                                                <TableRow key={product.id}>
                                                    <TableCell className="font-medium">{product.product}</TableCell>
                                                    <TableCell>{product.quantity}</TableCell>
                                                    <TableCell>{product.reason}</TableCell>
                                                    <TableCell>{formatDate(product.date_occurred)}</TableCell>
                                                    <TableCell>{product.warehouse || 'N/A'}</TableCell>
                                                    <TableCell className="text-right">
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end">
                                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                                <DropdownMenuItem asChild>
                                                                    <Link href={`/inventory/damageProducts/${product.id}`}>View Details</Link>
                                                                </DropdownMenuItem>
                                                                {/* Add delete/edit options here if needed */}
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={6} className="h-24 text-center">
                                                    No damaged products match your filters.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    );
}