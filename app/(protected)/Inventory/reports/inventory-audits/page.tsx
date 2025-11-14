'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useDebounce } from 'use-debounce';
import { toast, Toaster } from 'sonner';
import { getInventoryAudits,generateInventoryAudits,} from '@/app/(protected)/Inventory/reports/actions/reports';
import * as T from '@/app/(protected)/Inventory/reports/types/ReportTypes';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow,} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, } from '@/components/ui/pagination';
import { ArrowUpDown, Search } from 'lucide-react';

const ITEMS_PER_PAGE = 10;

export default function InventoryAuditPage() {
    const [audits, setAudits] = useState<T.InventoryAudit[]>([]);
    const [loading, setLoading] = useState(true);
    const [isGenerating, setIsGenerating] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [ordering, setOrdering] = useState<string>('-last_audit_date');
    const [debouncedSearchTerm] = useDebounce(searchTerm, 300);

    const columns = [
        { key: 'product_name', label: 'Product Name', sortable: true },
        { key: 'product_sku', label: 'SKU', sortable: true },
        { key: 'current_purchase_price', label: 'Avg. Buy Price', sortable: false },
        { key: 'total_purchased_quantity', label: 'Purchased', sortable: true },
        { key: 'total_sold_quantity', label: 'Sold', sortable: true },
        { key: 'total_damaged_quantity', label: 'Damaged', sortable: true },
        { key: 'manual_count', label: 'Stock On Hand', sortable: true },
        { key: 'last_audit_date', label: 'Last Update', sortable: true },
    ];

    const fetchAudits = useCallback(async (page: number, search: string, order: string) => {
    setLoading(true);
        try {
            const params = new URLSearchParams();
            params.append('page', String(page));
            params.append('page_size', String(ITEMS_PER_PAGE));
            if (search) params.append('search', search);
            if (order) params.append('ordering', order);

            const data = await getInventoryAudits(params);
            // Extract the results array from the response
            setAudits(data.results);
            setTotalCount(data.count);
            setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
        } catch (e: any) {
            toast.error(e.message || 'Failed to load inventory audits.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAudits(currentPage, debouncedSearchTerm, ordering);
    }, [currentPage, debouncedSearchTerm, ordering, fetchAudits]);

    useEffect(() => {
        if (currentPage !== 1) {
            setCurrentPage(1);
        }
    }, [debouncedSearchTerm, ordering]);


    const handleSort = (key: string) => {
        if (ordering === key) {
            setOrdering(`-${key}`);
        } else {
            setOrdering(key);
        }
    };

    const handleGenerateReport = async () => {
        setIsGenerating(true);
        toast.promise(generateInventoryAudits(), {
            loading: 'Generating new audit report...',
            success: (result) => {
                if (result.success) {
                    fetchAudits(1, '', ordering);
                    return 'Audit report generated successfully.';
                } else {
                    throw new Error(result.message);
                }
            },
            error: (err) => err.message || 'Failed to generate report.',
            finally: () => setIsGenerating(false),
        });
    };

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

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE + 1;

    return (
        <div className="w-full max-w-7xl mx-auto mt-8">
            <Toaster />
            <h1 className="text-3xl font-bold mb-8">Inventory Audit Report</h1>
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <CardTitle>Audits ({totalCount})</CardTitle>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4 w-full sm:w-auto">
                           <div className="relative w-full sm:w-64">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Search className="h-5 w-5 text-gray-400" />
                                </div>
                                <Input
                                    type="text"
                                    placeholder="Search by Product..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                            <Button onClick={handleGenerateReport} disabled={isGenerating} className="w-full sm:w-auto">
                                {isGenerating ? 'Generating...' : 'Generate Latest Report'}
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="rounded-md border-t">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-16">SL#</TableHead>
                                    {columns.map(column => (
                                        <TableHead key={column.key}>
                                            {column.sortable ? (
                                                <Button variant="ghost" onClick={() => handleSort(column.key)} className="px-1">
                                                    {column.label}
                                                    <ArrowUpDown className="ml-2 h-4 w-4" />
                                                </Button>
                                            ) : (
                                                column.label
                                            )}
                                        </TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={columns.length + 1} className="text-center h-48">
                                            Loading inventory audits...
                                        </TableCell>
                                    </TableRow>
                                ) : audits.length > 0 ? (
                                    audits.map((audit, index) => (
                                        <TableRow key={audit.id}>
                                            <TableCell className="font-medium">{startIndex + index}</TableCell>
                                            {columns.map(column => (
                                                <TableCell key={column.key}>
                                                    {column.key === 'last_audit_date' ? 
                                                        new Date(audit.last_audit_date).toLocaleString() : 
                                                        String(audit[column.key as keyof T.InventoryAudit] ?? 'N/A')
                                                    }
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={columns.length + 1} className="text-center h-48">
                                            No audits found.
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
                            Showing <strong>{Math.min(startIndex, totalCount)}-{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}</strong> of <strong>{totalCount}</strong> audits
                        </div>
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); setCurrentPage(p => Math.max(1, p - 1)); }} aria-disabled={currentPage === 1} className={currentPage === 1 ? "pointer-events-none opacity-50" : ""} />
                                </PaginationItem>
                                {generatePageNumbers().map((page, index) => (
                                    <PaginationItem key={index}>
                                        {page === '...' ? <span className="px-4 py-2">...</span> : 
                                        <PaginationLink href="#" isActive={currentPage === page} onClick={(e) => { e.preventDefault(); setCurrentPage(page as number); }}>{page}</PaginationLink>}
                                    </PaginationItem>
                                ))}
                                <PaginationItem>
                                    <PaginationNext href="#" onClick={(e) => { e.preventDefault(); setCurrentPage(p => Math.min(totalPages, p + 1)); }} aria-disabled={currentPage === totalPages} className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""} />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </CardFooter>
                )}
            </Card>
        </div>
    );
}