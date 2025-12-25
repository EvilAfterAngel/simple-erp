'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { getCentralCashes } from '../../account-transfers/actions/AllAccounts';
import { CentralCash } from '../../account-transfers/types/AllAccounts.types';
import Link from 'next/link';

export default function CentralCashLedgerSelectorPage() {
    const [accounts, setAccounts] = useState<CentralCash[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    useEffect(() => {
        const fetchAccounts = async () => {
            try {
                const data = await getCentralCashes();
                setAccounts(data);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load accounts.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchAccounts();
    }, []);

    const handleSelectAccount = (accountId: number) => {
        router.push(`/Accounts/daily-reports/central-cash-ledger/${accountId}`);
    };

    return (
        <div className="container mx-auto py-6">
            <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" asChild className="mb-4">
                    {/* NOTE: This implementation uses a static Link to navigate back to /Sale */}
                    <Link href="/Accounts/daily-reports">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                    </Link>
                </Button>
            </div>
            <Card className="max-w-2xl mx-auto">
                <CardHeader>
                    <CardTitle>Central Cash Ledger</CardTitle>
                    <CardDescription>Please select a Central Cash account to view its ledger.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading && <div className="flex items-center justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>}
                    {error && <p className="text-center text-destructive">{error}</p>}
                    {!isLoading && !error && (
                        <div className="space-y-4">
                            {accounts.length > 0 ? (
                                accounts.map(account => (
                                    <div key={account.id} className="flex items-center justify-between p-4 border rounded-md">
                                        <div>
                                            <p className="font-semibold">{account.name}</p>
                                            <p className="text-sm text-muted-foreground">{account.location}</p>
                                        </div>
                                        <Button onClick={() => handleSelectAccount(account.id)}>View Ledger</Button>
                                    </div>
                                ))
                            ) : (
                                <p className="text-center text-muted-foreground">No Central Cash accounts found.</p>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}