// app/Inventory/reports/valuation/page.tsx

'use client';

import React, { useState, useEffect } from 'react';
import * as Actions from '@/app/(protected)/Inventory/reports/actions/reports';
import * as T from '@/app/(protected)/Inventory/reports/types/ReportTypes';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';


function InventoryValuationReportPage() {
    const [reports, setReports] = useState<T.InventoryValuationReport[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [params, setParams] = useState(new URLSearchParams(''));

    const columns = [
        { key: 'product_name', label: 'Product Name' },
        { key: 'product_sku', label: 'Product SKU' },
        { key: 'warehouse_name', label: 'Warehouse' },
        { key: 'quantity', label: 'Quantity' },
        { key: 'unit_cost', label: 'Unit Cost' },
        { key: 'total_value', label: 'Total Value' },
        { key: 'report_date', label: 'Report Date' },
    ];

    useEffect(() => {
        async function loadReports() {
            setLoading(true);
            setError(null);

            try {
                const data = await Actions.getInventoryValuationReports(params);
                console.log("API Data:", data);
                setReports(data.results);
            } catch (e: any) {
                setError(e.message || 'Failed to load inventory valuation reports.');
            } finally {
                setLoading(false);
            }
        }

        loadReports();
    }, [params]);

    const handleSearch = (searchTerm: string) => {
        setSearch(searchTerm);
        if (searchTerm) {
            setParams(new URLSearchParams({ search: searchTerm }));
        } else {
            setParams(new URLSearchParams(''));
        }
    };

    const handleGenerateReport = async () => {
        setLoading(true);
        setError(null);

        try {
            const result = await Actions.generateInventoryValuationReport();
            if (result.success) {
                toast.success("Inventory valuation report generated successfully!", {
                    description: result.message,
                });
                // Refresh the reports list
                const data = await Actions.getInventoryValuationReports(new URLSearchParams(''));
                setReports(data.results);
            } else {
                toast.error("Failed to generate inventory valuation report.", {
                    description: result.message || 'An unexpected error occurred.',
                });
            }
        } catch (e: any) {
            toast.error("Failed to generate inventory valuation report.", {
                description: e.message || 'An unexpected error occurred.',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-4">
            <h1 className="text-2xl font-bold mb-4">Inventory Valuation Reports</h1>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <Input
                    type="text"
                    placeholder="Search by Product Name or SKU"
                    value={search}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="max-w-sm"
                />

                <Button onClick={handleGenerateReport} disabled={loading}>
                    {loading ? (
                        <>
                            Generating...
                            <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                        </>
                    ) : (
                        'Generate Report'
                    )}
                </Button>
            </div>

            <Card className="rounded-md border">
                <CardHeader>
                    <CardTitle>Inventory Valuation Report Data</CardTitle>
                    <CardDescription>
                        Here you can view and manage inventory valuation report data.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading && reports.length === 0 ? (
                        <div className="flex items-center justify-center h-48">
                            <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                            <p>Loading Inventory Valuation Reports...</p>
                        </div>
                    ) : error ? (
                        <div className="text-red-500 text-center p-4">{error}</div>
                    ) : reports.length === 0 ? (
                        <div className="text-center p-4 text-muted-foreground">
                            No inventory valuation reports found. Generate a report to get started.
                        </div>
                    ) : (
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        {columns.map(column => (
                                            <TableHead key={column.key}>{column.label}</TableHead>
                                        ))}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {reports.map(report => (
                                        <TableRow key={report.id}>
                                            <TableCell className="font-medium">{report.product.product_name}</TableCell>
                                            <TableCell>{report.product.product_sku}</TableCell>
                                            <TableCell>{report.warehouse.warehouse_name}</TableCell>
                                            <TableCell>{report.quantity}</TableCell>
                                            <TableCell>{formatCurrency(report.unit_cost)}</TableCell>
                                            <TableCell className="font-medium">{formatCurrency(report.total_value)}</TableCell>
                                            <TableCell>{formatDateTime(report.report_date)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

export default InventoryValuationReportPage;