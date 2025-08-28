'use client';

import React, { useState, useEffect } from 'react';
import * as Actions from '@/app/inventory/reports/actions/reports';
import { generateInventoryAudits } from '@/app/inventory/reports/actions/reports';
import * as T from '@/app/inventory/reports/types/ReportTypes';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow,} from "@/components/ui/table";

function InventoryAuditPage() {
    const [audits, setAudits] = useState<T.InventoryAudit[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [params, setParams] = useState(new URLSearchParams(''));

    const columns = [
        { key: 'product_name', label: 'Product Name' },
        { key: 'product_sku', label: 'Product SKU' },
        { key: 'created_by_email', label: 'Created By Email' },
        { key: 'current_purchase_price', label: 'Purchase Price' },
        { key: 'total_purchased_quantity', label: 'Purchased Quantity' },
        { key: 'total_sold_quantity', label: 'Sold Quantity' },
        { key: 'total_damaged_quantity', label: 'Damaged Quantity' },
        { key: 'manual_count', label: 'Manual Count' },
        { key: 'last_audit_date', label: 'Last Audit Date' },
    ];

    useEffect(() => {
        async function loadAudits() {
            setLoading(true);
            setError(null);

            try {
                const data = await Actions.getInventoryAudits(params);
                console.log("API Data:", data);
                setAudits(data.results);
            } catch (e: any) {
                setError(e.message || 'Failed to load inventory audits.');
            } finally {
                setLoading(false);
            }
        }

        loadAudits();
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
            const result = await generateInventoryAudits();
            if (result.success) {
                setParams(new URLSearchParams(''));
            } else {
                setError(result.message);
            }
        } catch (e: any) {
            setError(e.message || 'Failed to generate inventory audit reports.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="p-4">
                <div className="flex items-center justify-center h-64">
                    <p>Loading Inventory Audits...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-4">
                <div className="text-red-500">{error}</div>
            </div>
        );
    }

    return (
        <div className="p-4">
            <h1 className="text-2xl font-bold mb-4">Inventory Audits</h1>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <Input
                    type="text"
                    placeholder="Search by Product Name"
                    value={search}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="max-w-sm"
                />
                <Button onClick={handleGenerateReport} disabled={loading}>
                    {loading ? 'Generating...' : 'Generate Report'}
                </Button>
            </div>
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
                        {audits.length > 0 ? (
                            audits.map(audit => (
                                <TableRow key={audit.id}>
                                    {columns.map(column => (
                                        <TableCell key={column.key}>
                                            {column.key === 'last_audit_date' ? (
                                                new Date(audit[column.key as keyof T.InventoryAudit] as string).toLocaleDateString()
                                            ) : (
                                                // Added toString() to ensure ReactNode compatibility
                                                (audit[column.key as keyof T.InventoryAudit] as any)?.toString() // Use optional chaining and explicit toString
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={columns.length} className="text-center">
                                    No audits found
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

export default InventoryAuditPage;