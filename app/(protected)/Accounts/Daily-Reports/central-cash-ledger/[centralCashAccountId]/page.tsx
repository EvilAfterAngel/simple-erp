'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, ArrowLeft, ChevronLeft, ChevronRight, Printer, X, Calendar } from 'lucide-react';
import { getCentralCashLedger } from '../../actions/ReportActions';
import { LedgerEntry } from '../../types/ReportTypes';
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";
import BreadCrumb from "@/components/BreadCrumb";
import Link from 'next/link';

interface PageProps {
    params: Promise<{ centralCashAccountId: string }>;
}

export default function LedgerListPage({ params }: PageProps) {
    const [entries, setEntries] = useState<LedgerEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [resolvedParams, setResolvedParams] = useState<{ centralCashAccountId: string } | null>(null);

    // Filter & Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [totalCount, setTotalCount] = useState(0);
    const [hasNext, setHasNext] = useState(false);
    const [hasPrevious, setHasPrevious] = useState(false);

    const router = useRouter();

    useEffect(() => {
        const resolveParams = async () => {
            try {
                const resolved = await params;
                setResolvedParams(resolved);
            } catch (err) {
                setError('Failed to resolve parameters.');
            }
        };
        resolveParams();
    }, [params]);

    // Fetch Data Effect
    const fetchLedger = async (page: number) => {
        if (!resolvedParams?.centralCashAccountId) return;
        try {
            setIsLoading(true);
            const accountId = parseInt(resolvedParams.centralCashAccountId, 10);
            const data = await getCentralCashLedger(accountId, page, {
                start_date: startDate,
                end_date: endDate
            });
            
            setEntries(data.results || []);
            setTotalCount(data.count || 0);
            setHasNext(!!data.next);
            setHasPrevious(!!data.previous);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load ledger.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchLedger(currentPage);
    }, [resolvedParams, currentPage, startDate, endDate]);

    const handlePrint = async () => {
        if (!resolvedParams?.centralCashAccountId) return;
        try {
            setIsLoading(true);
            // Fetch ALL results for current filters (ignoring pagination)
            const data = await getCentralCashLedger(
                parseInt(resolvedParams.centralCashAccountId, 10), 
                1, 
                { start_date: startDate, end_date: endDate, print: true }
            );
            
            setEntries(data.results);
            
            // Wait for React to render the full list, then trigger print
            setTimeout(() => {
                window.print();
                // After printing, revert to paginated view
                fetchLedger(currentPage);
            }, 500);
        } catch (err) {
            alert("Failed to prepare print report");
        } finally {
            setIsLoading(false);
        }
    };

    const handleRowClick = (transactionId: string) => {
        if (!resolvedParams?.centralCashAccountId) return;
        router.push(`/Accounts/daily-reports/central-cash-ledger/${resolvedParams.centralCashAccountId}/${transactionId}`);
    };

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <header className="relative flex h-16 shrink-0 items-center gap-2 no-print transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
                    <div className="flex items-center gap-2 px-4">
                        <SidebarTrigger className="-ml-1" />
                        <Separator orientation="vertical" className="mr-2 h-4" />
                        <BreadCrumb />
                    </div>
                </header>

                <div className="container mx-auto py-6 px-4">
                    {/* Header Section */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4 no-print">
                        <div className="flex items-center">
                            <Button variant="outline" size="sm" asChild>
                                <Link href="/Accounts/daily-reports/central-cash-ledger">
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Go Back
                                </Link>
                            </Button>
                            <h1 className="text-2xl font-bold ml-4">Central Cash Ledger</h1>
                        </div>
                        
                        <Button onClick={handlePrint} variant="default" disabled={isLoading}>
                            <Printer className="mr-2 h-4 w-4" />
                            Print Report
                        </Button>
                    </div>

                    {/* Filters Section */}
                    <Card className="mb-6 no-print">
                        <CardContent className="pt-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium flex items-center">
                                        <Calendar className="mr-2 h-4 w-4" /> Start Date
                                    </label>
                                    <Input 
                                        type="date" 
                                        value={startDate} 
                                        onChange={(e) => { setStartDate(e.target.value); setCurrentPage(1); }} 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium flex items-center">
                                        <Calendar className="mr-2 h-4 w-4" /> End Date
                                    </label>
                                    <Input 
                                        type="date" 
                                        value={endDate} 
                                        onChange={(e) => { setEndDate(e.target.value); setCurrentPage(1); }} 
                                    />
                                </div>
                                <Button 
                                    variant="outline" 
                                    onClick={() => { setStartDate(''); setEndDate(''); setCurrentPage(1); }}
                                    className="w-full md:w-auto"
                                >
                                    <X className="mr-2 h-4 w-4" /> Clear Filters
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Table Section */}
                    <Card className="print:shadow-none print:border-none">
                        <CardHeader className="print:px-0">
                            <CardTitle>Transaction History</CardTitle>
                            <CardDescription>
                                Account: {resolvedParams?.centralCashAccountId} | 
                                {startDate && endDate ? ` Range: ${startDate} to ${endDate}` : " Showing all history"}
                                <span className="block mt-1 font-bold no-print">Total Entries: {totalCount}</span>
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="print:px-0">
                            <div className="rounded-md border print:border-none">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Summary</TableHead>
                                            <TableHead className="text-right">Amount</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {isLoading && entries.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={4} className="text-center py-8">
                                                    <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                                                </TableCell>
                                            </TableRow>
                                        )}
                                        {!isLoading && entries.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={4} className="text-center py-8">
                                                    No entries found for the selected criteria.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                        {entries.map(entry => (
                                            <TableRow 
                                                key={entry.id} 
                                                onClick={() => handleRowClick(entry.id)} 
                                                className="cursor-pointer hover:bg-muted/50 transition-colors print:break-inside-avoid"
                                            >
                                                <TableCell className="whitespace-nowrap">
                                                    {new Date(entry.date).toLocaleDateString()}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className="capitalize">
                                                        {entry.type.replace(/_/g, ' ')}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>{entry.summary}</TableCell>
                                                <TableCell className="text-right font-medium">
                                                    {parseFloat(entry.amount.toString()).toLocaleString('en-US', { 
                                                        style: 'currency', 
                                                        currency: 'BDT' 
                                                    })}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Pagination Controls */}
                            <div className="flex items-center justify-between space-x-2 py-4 no-print">
                                <div className="text-sm text-muted-foreground">
                                    Page {currentPage} of {Math.ceil(totalCount / 20) || 1}
                                </div>
                                <div className="flex space-x-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={!hasPrevious || isLoading}
                                    >
                                        <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage(prev => prev + 1)}
                                        disabled={!hasNext || isLoading}
                                    >
                                        Next <ChevronRight className="h-4 w-4 ml-1" />
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </SidebarInset>

            {/* Global Styles for Printing */}
            <style jsx global>{`
                @media print {
                    .no-print, 
                    header, 
                    aside, 
                    button,
                    .sidebar-trigger,
                    [role="separator"] {
                        display: none !important;
                    }
                    .container {
                        width: 100% !important;
                        max-width: none !important;
                        padding: 0 !important;
                        margin: 0 !important;
                    }
                    body {
                        background-color: white !important;
                    }
                    table {
                        font-size: 12px;
                    }
                }
            `}</style>
        </SidebarProvider>
    );
}