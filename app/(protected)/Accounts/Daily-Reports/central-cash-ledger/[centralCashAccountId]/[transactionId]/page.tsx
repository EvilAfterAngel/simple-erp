'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, ArrowLeft } from 'lucide-react';
import { LedgerDetail } from '../../../types/ReportTypes';
import { getCentralCashLedgerDetail } from '../../../actions/ReportActions';

interface PageProps {
    params: Promise<{
        centralCashAccountId: string;
        transactionId: string;
    }>;
}

// Helper component to render transfer details
const TransferDetails = ({ detail }: { detail: LedgerDetail }) => {
    if (detail.type !== 'transfer_in' && detail.type !== 'transfer_out') return null;
    return (
        <div className="grid grid-cols-2 gap-4">
            <div><p className="text-sm text-muted-foreground">From Account</p><p>{detail.from_account}</p></div>
            <div><p className="text-sm text-muted-foreground">To Account</p><p>{detail.to_account}</p></div>
            <div><p className="text-sm text-muted-foreground">Branch</p><p>{detail.branch}</p></div>
            <div><p className="text-sm text-muted-foreground">User</p><p>{detail.user}</p></div>
            <div className="col-span-2"><p className="text-sm text-muted-foreground">Notes</p><p>{detail.notes || 'N/A'}</p></div>
        </div>
    );
};

// Helper component to render deposit/withdrawal details
const DirectMovementDetails = ({ detail }: { detail: LedgerDetail }) => {
    if (detail.type !== 'capital_deposit' && detail.type !== 'owner_withdrawal') return null;
    return (
        <div className="grid grid-cols-2 gap-4">
            <div><p className="text-sm text-muted-foreground">Account</p><p>{detail.central_cash_name}</p></div>
            <div><p className="text-sm text-muted-foreground">User</p><p>{detail.user_email}</p></div>
            <div className="col-span-2"><p className="text-sm text-muted-foreground">Notes</p><p>{detail.notes || 'N/A'}</p></div>
        </div>
    );
};

export default function LedgerDetailPage({ params }: PageProps) {
    const [detail, setDetail] = useState<LedgerDetail | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [resolvedParams, setResolvedParams] = useState<{ centralCashAccountId: string; transactionId: string } | null>(null);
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
        if (!resolvedParams?.centralCashAccountId || !resolvedParams?.transactionId) return;

        const fetchDetail = async () => {
            try {
                setIsLoading(true);
                const accountId = parseInt(resolvedParams.centralCashAccountId, 10);
                const data = await getCentralCashLedgerDetail(accountId, resolvedParams.transactionId);
                setDetail(data);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load details.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchDetail();
    }, [resolvedParams]);

    if (isLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    if (error) return <div className="text-center py-12 text-destructive">{error}</div>;
    if (!detail) return <div className="text-center py-12">Transaction details not found.</div>;

    return (
        <div className="container mx-auto py-6">
            <div className="flex items-center mb-4">
                 <Button variant="outline" size="icon" onClick={() => router.back()}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <h1 className="text-2xl font-bold ml-4">Ledger Entry Details</h1>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle>Transaction: {resolvedParams?.transactionId}</CardTitle>
                            <CardDescription>{new Date(detail.date).toUTCString()}</CardDescription>
                        </div>
                        <Badge variant="outline" className="text-lg">
                            {detail.type.replace(/_/g, ' ')}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div>
                        <p className="text-sm text-muted-foreground">Amount</p>
                        <p className="text-4xl font-bold">
                             {parseFloat(detail.amount).toLocaleString('en-US', { style: 'currency', currency: 'BDT' })}
                        </p>
                    </div>
                    <hr />
                    <TransferDetails detail={detail} />
                    <DirectMovementDetails detail={detail} />
                </CardContent>
            </Card>
        </div>
    );
}