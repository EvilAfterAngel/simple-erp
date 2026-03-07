'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft } from 'lucide-react';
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

    useEffect(() => {
        if (!resolvedParams?.centralCashAccountId) return;

        const fetchLedger = async () => {
            try {
                setIsLoading(true);
                const accountId = parseInt(resolvedParams.centralCashAccountId, 10);
                const data = await getCentralCashLedger(accountId);
                setEntries(data);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load ledger.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchLedger();
    }, [resolvedParams]);

    const handleRowClick = (transactionId: string) => {
        if (!resolvedParams?.centralCashAccountId) return;
        router.push(`/Accounts/daily-reports/central-cash-ledger/${resolvedParams.centralCashAccountId}/${transactionId}`);
    };

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <header className="relative flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
                    <div className="flex items-center gap-2 px-4">
                        <SidebarTrigger className="-ml-1" />
                        <Separator orientation="vertical" className="mr-2 h-4" />
                        <BreadCrumb />
                    </div>
                </header>
                <div className="container mx-auto py-6 px-4">
                    <div className="flex items-center mb-4">
                        <Button variant="outline" size="sm" asChild className="mb-4">
                            <Link href="/Accounts/daily-reports/central-cash-ledger">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Go Back
                            </Link>
                        </Button>
                        <h1 className="text-2xl font-bold ml-4">Central Cash Ledger</h1>
                    </div>
                    <Card>
                        <CardHeader>
                            <CardTitle>Transaction History</CardTitle>
                            <CardDescription>
                                Showing all movements for account: {resolvedParams?.centralCashAccountId}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="rounded-md border">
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
                                        {isLoading && (
                                            <TableRow>
                                                <TableCell colSpan={4} className="text-center py-8">
                                                    <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                                                </TableCell>
                                            </TableRow>
                                        )}
                                        {error && (
                                            <TableRow>
                                                <TableCell colSpan={4} className="text-center py-8 text-destructive">
                                                    {error}
                                                </TableCell>
                                            </TableRow>
                                        )}
                                        {!isLoading && entries.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={4} className="text-center py-8">
                                                    No ledger entries found.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                        {!isLoading && entries.map(entry => (
                                            <TableRow 
                                                key={entry.id} 
                                                onClick={() => handleRowClick(entry.id)} 
                                                className="cursor-pointer hover:bg-muted/50 transition-colors"
                                            >
                                                <TableCell>{new Date(entry.date).toLocaleString()}</TableCell>
                                                <TableCell>
                                                    <Badge variant="outline">
                                                        {entry.type.replace(/_/g, ' ')}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="max-w-xs truncate">{entry.summary}</TableCell>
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
                        </CardContent>
                    </Card>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}