'use client';

import { useState, useEffect } from 'react';
import { useAuth } from "@/context/AuthContext";
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2, Landmark } from 'lucide-react';
import { getCentralCashes } from '../../account-transfers/actions/AllAccounts';
import { CentralCash } from '../../account-transfers/types/AllAccounts.types';
import Link from 'next/link';

export default function CentralCashLedgerSelectorPage() {
    const { can, loading: authLoading } = useAuth();
    const [accounts, setAccounts] = useState<CentralCash[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    useEffect(() => {
        if (authLoading) return;
        
        const fetchAccounts = async () => {
            try {
                setIsLoading(true);
                const data = await getCentralCashes();
                setAccounts(data);
                setError(null);
            } catch (err: any) {
                setError(err.message || 'Failed to load accounts.');
                console.error('Error fetching central cash accounts:', err);
            } finally {
                setIsLoading(false);
            }
        };
        
        fetchAccounts();
    }, [authLoading]);

    // Loading state
    if (authLoading) {
        return (
            <div className="min-h-screen bg-background p-4 md:p-8">
                <div className="max-w-6xl mx-auto text-center">
                    <Loader2 className="animate-spin mx-auto h-8 w-8" />
                    <p className="mt-2 text-muted-foreground">Loading permissions...</p>
                </div>
            </div>
        );
    }

    // Authorization check
    if (!can('view_report')) {
        return (
            <div className="min-h-screen bg-background p-4 md:p-8">
                <div className="max-w-6xl mx-auto text-center text-destructive font-bold">
                    Access Denied: You do not have permission to view reports.
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background p-4 md:p-8">
            <div className="max-w-6xl mx-auto">
                {/* Go Back button section */}
                <div className="flex items-center justify-between mb-4">
                    <Button variant="outline" size="sm" asChild>
                        <Link href="/Accounts/daily-reports">
                            <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                        </Link>
                    </Button>
                </div>

                {/* Header section */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold">Central Cash Ledger</h1>
                        <p className="text-muted-foreground">
                            Select an account to view its transaction history.
                        </p>
                    </div>
                </div>

                {/* Main content card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Available Central Cash Accounts</CardTitle>
                        <CardDescription>
                            Select an account to view its full transaction history.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {isLoading ? (
                            <div className="py-10 text-center">
                                <Loader2 className="animate-spin mx-auto h-6 w-6" />
                                <p className="mt-2 text-muted-foreground">Loading accounts...</p>
                            </div>
                        ) : error ? (
                            <div className="text-center py-4">
                                <p className="text-destructive font-medium">{error}</p>
                                <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => window.location.reload()} 
                                    className="mt-4"
                                >
                                    Try Again
                                </Button>
                            </div>
                        ) : accounts.length > 0 ? (
                            accounts.map(account => (
                                <div 
                                    key={account.id} 
                                    className="group flex items-center justify-between p-4 border rounded-xl hover:border-primary/50 hover:bg-muted/30 transition-all cursor-pointer"
                                    onClick={() => router.push(`/Accounts/daily-reports/central-cash-ledger/${account.id}`)}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="p-2 bg-primary/10 rounded-lg text-primary">
                                            <Landmark className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-lg">{account.name}</p>
                                            <p className="text-sm text-muted-foreground">{account.location || 'No location specified'}</p>
                                        </div>
                                    </div>
                                    <Button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            router.push(`/Accounts/daily-reports/central-cash-ledger/${account.id}`);
                                        }}
                                    >
                                        View Ledger
                                    </Button>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-10">
                                <p className="text-muted-foreground">No Central Cash accounts found.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}