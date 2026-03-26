// app/(protected)/Accounts/features/reports/pages/SupplierPaymentAnalysisPage.tsx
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
import { Loader2, AlertCircle, ArrowLeft, Download, Printer, TrendingUp } from "lucide-react";

// Types
import { SupplierPaymentAnalysisReport, SupplierPaymentDetail } from "../../types/account-types";

// Actions
import { getSupplierPaymentAnalysis } from "../../actions/account-actions";

const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(amount);
};

const formatDate = (dateString: string | null): string => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-BD", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

export default function SupplierPaymentAnalysisPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [report, setReport] = useState<SupplierPaymentAnalysisReport | null>(null);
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
            const result = await getSupplierPaymentAnalysis();
            if ("error" in result) throw new Error((result as any).error);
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
                    <h2 className="text-2xl font-bold">Supplier Payment Analysis</h2>
                    <p className="text-muted-foreground text-sm">Analysis of payment cycles and supplier payment behavior</p>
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

            {/* Summary Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <Card className="bg-primary/5">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Average Time to Pay</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-primary" />
                            <span className="text-3xl font-bold">{report.average_time_to_pay_days.toFixed(1)}</span>
                            <span className="text-muted-foreground">days</span>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Completed POs Analyzed</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{report.total_completed_pos_analyzed.toLocaleString()}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Generated At</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-sm">{formatDate(report.generated_at)}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Detailed Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Payment Details by Purchase Order</CardTitle>
                    <CardDescription>Detailed payment history for completed purchase orders</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>PO #</TableHead>
                                    <TableHead>Supplier</TableHead>
                                    <TableHead>Order Date</TableHead>
                                    <TableHead className="text-right">PO Total</TableHead>
                                    <TableHead className="text-right">Total Paid</TableHead>
                                    <TableHead className="text-right">Remaining Due</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Last Payment</TableHead>
                                    <TableHead>Time to Pay</TableHead>
                                    <TableHead>First Payment Method</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {report.details.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                                            No purchase order data found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    report.details.map((item: SupplierPaymentDetail, index: number) => (
                                        <TableRow key={index}>
                                            <TableCell className="font-mono">{item.po_number}</TableCell>
                                            <TableCell className="font-medium">{item.supplier_name}</TableCell>
                                            <TableCell>{formatDate(item.order_date)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.po_total)}</TableCell>
                                            <TableCell className="text-right text-green-600">{formatCurrency(item.total_paid)}</TableCell>
                                            <TableCell className="text-right font-bold text-red-600">{formatCurrency(item.remaining_due)}</TableCell>
                                            <TableCell>
                                                <Badge variant={item.status === "completed" ? "default" : "secondary"}>{item.status}</Badge>
                                            </TableCell>
                                            <TableCell>{formatDate(item.last_payment_date)}</TableCell>
                                            <TableCell>
                                                {item.time_to_pay_days !== null ? (
                                                    <Badge variant={item.time_to_pay_days <= 30 ? "default" : "destructive"}>
                                                        {item.time_to_pay_days} days
                                                    </Badge>
                                                ) : (
                                                    "N/A"
                                                )}
                                            </TableCell>
                                            <TableCell>{item.first_payment_method}</TableCell>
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