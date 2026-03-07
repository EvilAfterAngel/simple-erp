'use client';

import React, { useEffect, useState } from 'react';
import { getAccountTransfers } from './actions/AllAccounts';
import { AccountTransfer, PaginatedResponse } from './types/AllAccounts.types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Loader2, Printer, Download } from 'lucide-react';
import { toast } from 'sonner';
import { pdf } from '@react-pdf/renderer';
import { AccountTransferPDF } from './components/AccountTransferPDF';
import { getActiveOrganization } from '../../Settings/organization/actions/organization';
import { Organization } from '../../Settings/organization/types/organization';
import { useAuth } from '@/context/AuthContext';

export function AccountTransferHistory() {
    const { user } = useAuth();
    const [data, setData] = useState<PaginatedResponse<AccountTransfer> | null>(null);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [companyDetails, setCompanyDetails] = useState<Organization | null>(null);
    const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

    useEffect(() => {
        const loadInitial = async () => {
            setLoading(true);
            try {
                const [transfers, org] = await Promise.all([
                    getAccountTransfers(new URLSearchParams({ page: page.toString() })),
                    getActiveOrganization()
                ]);
                setData(transfers);
                setCompanyDetails(org);
            } catch (err) {
                toast.error("Failed to load history");
            } finally {
                setLoading(false);
            }
        };
        loadInitial();
    }, [page]);

    const handlePrintPreview = () => {
        if (!data || data.results.length === 0 || !companyDetails) return;
        const params = new URLSearchParams({
            data: encodeURIComponent(JSON.stringify(data.results)),
            company: encodeURIComponent(JSON.stringify(companyDetails)),
        });
        window.open(`/Accounts/account-transfers/print?${params.toString()}`, '_blank');
    };

    const generatePDF = async () => {
        if (!data || data.results.length === 0) return;
        setIsGeneratingPDF(true);
        try {
            const blob = await pdf(
                <AccountTransferPDF
                    reportData={data.results}
                    companyDetails={companyDetails}
                    user={user}
                />
            ).toBlob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `transfer-history-${format(new Date(), 'yyyy-MM-dd')}.pdf`;
            link.click();
            URL.revokeObjectURL(url);
            toast.success("PDF downloaded!");
        } catch (error) {
            toast.error("Failed to generate PDF");
        } finally {
            setIsGeneratingPDF(false);
        }
    };

    if (loading && !data) return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;

    return (
        <div className="space-y-4">
            <div className="flex justify-end gap-2 mb-2">
                <Button variant="outline" size="sm" onClick={handlePrintPreview} disabled={loading || !data?.results.length}>
                    <Printer className="mr-2 h-4 w-4" /> Preview PDF
                </Button>
                <Button size="sm" onClick={generatePDF} disabled={loading || !data?.results.length || isGeneratingPDF}>
                    {isGeneratingPDF ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                    Download PDF
                </Button>
            </div>

            <div className="rounded-md border bg-white">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>From</TableHead>
                            <TableHead>To</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead>User</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {data?.results.map((transfer) => (
                            <TableRow key={transfer.id}>
                                <TableCell className="whitespace-nowrap text-xs">
                                    {format(new Date(transfer.date), "dd MMM yyyy HH:mm")}
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col">
                                        <span className="font-medium text-sm">{transfer.from_account_display}</span>
                                        <span className="text-[10px] text-muted-foreground uppercase">{transfer.from_account_type}</span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col">
                                        <span className="font-medium text-sm">{transfer.to_account_display}</span>
                                        <span className="text-[10px] text-muted-foreground uppercase">{transfer.to_account_type}</span>
                                    </div>
                                </TableCell>
                                <TableCell className="text-right font-bold text-sm">
                                    {Number(transfer.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </TableCell>
                                <TableCell className="text-[10px] text-muted-foreground">{transfer.user}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Showing {data?.results.length} of {data?.count} transfers</p>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={!data?.previous}>Previous</Button>
                    <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={!data?.next}>Next</Button>
                </div>
            </div>
        </div>
    );
}