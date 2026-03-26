// Projects/features/transfers/components/TransferHistory.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { format } from "date-fns";

// UI Components
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, Printer, Download, Eye } from "lucide-react";

// Types
import { AccountTransfer } from "../../../actions/transfer-actions";

// Actions
import { getRecentTransfers } from "../../../actions/transfer-actions";

// Utils
import { formatCurrency, formatDateTime } from "@/lib/utils/utils";

export function TransferHistory() {
    const { user } = useAuth();
    const [transfers, setTransfers] = useState<AccountTransfer[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

    const fetchTransfers = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getRecentTransfers(20);
            setTransfers(data);
        } catch (error) {
            setError("Failed to load transfer history");
            toast.error("Failed to load transfer history");
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTransfers();
    }, [fetchTransfers]);

    const handlePrintPreview = () => {
        if (transfers.length === 0) {
            toast.info("No data available for print preview.");
            return;
        }
        // Print functionality
        window.print();
    };

    const handleExportPDF = async () => {
        if (transfers.length === 0) {
            toast.info("No data available to export.");
            return;
        }

        setIsGeneratingPDF(true);
        try {
            // PDF generation logic would go here
            toast.success("PDF download started!");
        } catch (error) {
            toast.error("Failed to generate PDF");
            console.error("PDF generation error:", error);
        } finally {
            setIsGeneratingPDF(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                ))}
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center py-8">
                <p className="text-destructive text-sm">{error}</p>
                <Button variant="outline" size="sm" onClick={fetchTransfers} className="mt-4">
                    Retry
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-end gap-2 mb-2 print:hidden">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePrintPreview}
                    disabled={loading || transfers.length === 0}
                >
                    <Printer className="mr-2 h-4 w-4" />
                    Print
                </Button>
                <Button
                    size="sm"
                    onClick={handleExportPDF}
                    disabled={loading || transfers.length === 0 || isGeneratingPDF}
                >
                    {isGeneratingPDF ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Download className="mr-2 h-4 w-4" />
                    )}
                    Export PDF
                </Button>
            </div>

            <Card>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>From</TableHead>
                                    <TableHead>To</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead>User</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {transfers.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                            No transfers found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    transfers.map((transfer) => (
                                        <TableRow key={transfer.id}>
                                            <TableCell className="whitespace-nowrap text-xs">
                                                {formatDateTime(transfer.date)}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-sm">{transfer.from_account_display}</span>
                                                    <span className="text-[10px] text-muted-foreground uppercase">
                                                        {transfer.from_account_type}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-sm">{transfer.to_account_display}</span>
                                                    <span className="text-[10px] text-muted-foreground uppercase">
                                                        {transfer.to_account_type}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right font-bold text-sm">
                                                {formatCurrency(parseFloat(transfer.amount))}
                                            </TableCell>
                                            <TableCell className="text-[10px] text-muted-foreground">
                                                {transfer.user}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="sm">
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}