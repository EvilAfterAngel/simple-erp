// app/(protected)/Accounts/features/reports/pages/AgedARPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, ArrowLeft, Download, Printer } from "lucide-react";

// Types
import { AgedAccountsReceivableReport } from "../../types/account-types";

// Actions
import { getAgedAccountsReceivable } from "../../actions/account-actions";

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(amount);
};

const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-BD", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

export default function AgedARPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [report, setReport] = useState<AgedAccountsReceivableReport | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const canView = can("view_report");

    const fetchReport = useCallback(async () => {
        if (!canView) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setError(null);
        try {
            const result = await getAgedAccountsReceivable();
            if ("error" in result) throw new Error(result.error);
            setReport(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load report");
        } finally {
            setIsLoading(false);
        }
    }, [canView]);

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    const handlePrint = () => {
        window.print();
    };

    const handleExport = () => {
        toast.info("Export functionality coming soon");
    };

    if (!canView) {
        return (
            <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                <p className="text-muted-foreground">You don't have permission to view this report.</p>
                <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (error || !report) {
        return (
            <div className="text-center py-12">
                <p className="text-destructive">{error || "Failed to load report"}</p>
                <Button variant="outline" className="mt-4" onClick={fetchReport}>
                    Retry
                </Button>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Aged Accounts Receivable</h2>
                    <p className="text-muted-foreground text-sm">Analysis of outstanding customer invoices by age</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handlePrint} disabled={isLoading}>
                        <Printer className="mr-2 h-4 w-4" /> Print
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleExport} disabled={isLoading}>
                        <Download className="mr-2 h-4 w-4" /> Export
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back
                    </Button>
                </div>
            </div>

            {/* Report Info */}
            <Card className="mb-6">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base">Report Information</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                            <p className="text-sm text-muted-foreground">Generated At</p>
                            <p className="font-medium">{formatDate(report.generated_at)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">As of Date</p>
                            <p className="font-medium">{formatDate(report.today)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Total Outstanding</p>
                            <p className="font-bold text-red-600">{formatCurrency(report.summary.total_due)}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Aging Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                <Card className="bg-green-50/50 dark:bg-green-950/20">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">0-30 Days</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl font-bold text-green-600">{formatCurrency(report.summary.total_bucket_0_30)}</div>
                    </CardContent>
                </Card>
                <Card className="bg-yellow-50/50 dark:bg-yellow-950/20">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">31-60 Days</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl font-bold text-yellow-600">{formatCurrency(report.summary.total_bucket_31_60)}</div>
                    </CardContent>
                </Card>
                <Card className="bg-orange-50/50 dark:bg-orange-950/20">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">61-90 Days</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl font-bold text-orange-600">{formatCurrency(report.summary.total_bucket_61_90)}</div>
                    </CardContent>
                </Card>
                <Card className="bg-red-50/50 dark:bg-red-950/20">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">90+ Days</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl font-bold text-red-600">{formatCurrency(report.summary.total_bucket_90_plus)}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Detailed Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Outstanding Invoices by Customer</CardTitle>
                    <CardDescription>Detailed aging of all unpaid invoices</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Customer</TableHead>
                                    <TableHead>Invoice #</TableHead>
                                    <TableHead>Invoice Date</TableHead>
                                    <TableHead className="text-right">Total Value</TableHead>
                                    <TableHead className="text-right">Total Paid</TableHead>
                                    <TableHead className="text-right">Current Due</TableHead>
                                    <TableHead className="text-right">0-30 Days</TableHead>
                                    <TableHead className="text-right">31-60 Days</TableHead>
                                    <TableHead className="text-right">61-90 Days</TableHead>
                                    <TableHead className="text-right">90+ Days</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {report.details.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                                            No outstanding invoices found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    report.details.map((item, index) => (
                                        <TableRow key={index}>
                                            <TableCell className="font-medium">{item.customer_name}</TableCell>
                                            <TableCell className="font-mono">{item.invoice_number}</TableCell>
                                            <TableCell>{formatDate(item.invoice_date)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.total_invoice_value)}</TableCell>
                                            <TableCell className="text-right text-green-600">{formatCurrency(item.total_paid)}</TableCell>
                                            <TableCell className="text-right font-bold text-red-600">{formatCurrency(item.current_due)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.bucket_0_30)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.bucket_31_60)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.bucket_61_90)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.bucket_90_plus)}</TableCell>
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