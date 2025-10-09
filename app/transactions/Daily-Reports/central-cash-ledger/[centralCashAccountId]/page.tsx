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
        router.push(`/transactions/Daily-Reports/central-cash-ledger/${resolvedParams.centralCashAccountId}/${transactionId}`);
    };

    return (
        <div className="container mx-auto py-6">
            <div className="flex items-center mb-4">
                 <Button variant="outline" size="icon" onClick={() => router.back()}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <h1 className="text-2xl font-bold ml-4">Central Cash Ledger</h1>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Transaction History</CardTitle>
                    <CardDescription>Showing all movements for this account.</CardDescription>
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
                                {isLoading && <TableRow><TableCell colSpan={4} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>}
                                {error && <TableRow><TableCell colSpan={4} className="text-center py-8 text-destructive">{error}</TableCell></TableRow>}
                                {!isLoading && entries.length === 0 && <TableRow><TableCell colSpan={4} className="text-center py-8">No ledger entries found.</TableCell></TableRow>}
                                {!isLoading && entries.map(entry => (
                                    <TableRow key={entry.id} onClick={() => handleRowClick(entry.id)} className="cursor-pointer">
                                        <TableCell>{new Date(entry.date).toLocaleString()}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline">
                                                {entry.type.replace(/_/g, ' ')}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="max-w-xs truncate">{entry.summary}</TableCell>
                                        <TableCell className="text-right font-medium">
                                            {parseFloat(entry.amount.toString()).toLocaleString('en-US', { style: 'currency', currency: 'BDT' })}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}