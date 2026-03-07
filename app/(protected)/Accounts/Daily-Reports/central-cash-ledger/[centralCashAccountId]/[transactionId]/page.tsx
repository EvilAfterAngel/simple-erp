'use client';

import { useState, useEffect, use } from 'react';
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, ArrowLeft } from 'lucide-react';
import { LedgerDetail } from '../../../types/ReportTypes';
import { getCentralCashLedgerDetail } from '../../../actions/ReportActions';
import Link from 'next/link';

interface PageProps {
    params: Promise<{
        centralCashAccountId: string;
        transactionId: string;
    }>;
}

export default function LedgerDetailPage({ params }: PageProps) {
    const { can, loading: authLoading } = useAuth();
    
    const resolvedParams = use(params);
    
    const [detail, setDetail] = useState<LedgerDetail | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchDetail = async () => {
            try {
                setIsLoading(true);
                const data = await getCentralCashLedgerDetail(
                    parseInt(resolvedParams.centralCashAccountId), 
                    resolvedParams.transactionId
                );
                setDetail(data);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setIsLoading(false);
            }
        };
        fetchDetail();
    }, [resolvedParams]);

    if (authLoading || isLoading) {
        return <div className="flex items-center justify-center h-[60vh]"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    if (!can('view_report')) {
        return <div className="p-12 text-center text-destructive font-bold">Access Denied: You do not have permission to view ledger details.</div>;
    }

    if (error) return <div className="text-center py-12 text-destructive">{error}</div>;
    if (!detail) return <div className="text-center py-12">Transaction details not found.</div>;

    return (
        <div className="container mx-auto py-6 px-4 max-w-4xl">
            <Button variant="outline" size="sm" asChild className="mb-6">
                <Link href={`/Accounts/daily-reports/central-cash-ledger/${resolvedParams.centralCashAccountId}`}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Ledger
                </Link>
            </Button>
            
            <Card className="shadow-lg border-primary/10">
                <CardHeader className="border-b bg-muted/30">
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle className="text-2xl">Transaction Details</CardTitle>
                            <CardDescription>ID: {resolvedParams.transactionId}</CardDescription>
                            <p className="text-xs text-muted-foreground mt-1">{new Date(detail.date).toLocaleString()}</p>
                        </div>
                        <Badge variant="secondary" className="capitalize px-4 py-1 text-sm">
                            {detail.type.replace(/_/g, ' ')}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-8 pt-8">
                    <div className="flex flex-col items-center justify-center py-4 bg-primary/5 rounded-xl border border-primary/10">
                        <p className="text-sm text-muted-foreground uppercase tracking-wider mb-1">Transaction Amount</p>
                        <p className="text-5xl font-black text-primary">
                            {new Intl.NumberFormat('en-BD', { style: 'currency', currency: 'BDT' }).format(
                                typeof detail.amount === 'string' ? parseFloat(detail.amount) : detail.amount
                            )}
                        </p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 px-2">
                        {(detail.type === 'transfer_in' || detail.type === 'transfer_out') && (
                            <>
                                <DetailItem label="From Account" value={detail.from_account} />
                                <DetailItem label="To Account" value={detail.to_account} />
                                <DetailItem label="Processing Branch" value={detail.branch} />
                                <DetailItem label="Processed By" value={detail.user} />
                            </>
                        )}

                        {(detail.type === 'capital_deposit' || detail.type === 'owner_withdrawal') && (
                            <>
                                <DetailItem label="Cash Account" value={detail.central_cash_name} />
                                {/* FIX: Convert user_email to string if it's a number */}
                                <DetailItem label="Authorized By" value={detail.user_email?.toString() || 'N/A'} />
                            </>
                        )}
                        
                        <div className="col-span-full border-t pt-4">
                            <DetailItem label="Transaction Notes" value={detail.notes || 'No notes provided for this transaction.'} />
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

// FIX: Update DetailItem to handle any type safely
function DetailItem({ label, value }: { label: string; value: any }) {
    // Convert any value to string safely
    const displayValue = value === null || value === undefined 
        ? 'N/A' 
        : typeof value === 'object' 
            ? JSON.stringify(value) 
            : String(value);
    
    return (
        <div className="space-y-1">
            <p className="text-xs font-bold uppercase text-muted-foreground">{label}</p>
            <p className="text-base font-medium">{displayValue}</p>
        </div>
    );
}