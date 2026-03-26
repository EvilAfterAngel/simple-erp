// app/(protected)/Accounts/features/daily-reports/pages/CashInHandPage.tsx
"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { format } from "date-fns";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Calendar as CalendarIcon, Printer, Download, ArrowLeft } from "lucide-react";

// Types
import { CashInHandEntry } from "../../types/account-types";

// Actions
import { getCashInHand } from "../../actions/dashboard-actions";

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(amount);
};

export default function CashInHandPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [reportData, setReportData] = useState<CashInHandEntry[]>([]);
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const canView = can("view_report");

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const dateString = format(selectedDate, "yyyy-MM-dd");
                const data = await getCashInHand(dateString);
                setReportData(data);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to load report");
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [selectedDate]);

    const totals = useMemo(() => {
        return reportData.reduce(
            (acc, entry) => ({
                opening: acc.opening + entry.opening_balance,
                received: acc.received + entry.received_amount,
                deposited: acc.deposited + entry.deposit_amount,
                closing: acc.closing + entry.closing_balance,
            }),
            { opening: 0, received: 0, deposited: 0, closing: 0 }
        );
    }, [reportData]);

    const handlePrint = () => {
        window.print();
    };

    if (!canView) {
        return (
            <div className="text-center py-12">
                <p className="text-muted-foreground">You don't have permission to view this report.</p>
                <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Cash in Hand Report</h2>
                    <p className="text-muted-foreground text-sm">Daily cash balances across all branches</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handlePrint} disabled={isLoading || reportData.length === 0}>
                        <Printer className="mr-2 h-4 w-4" /> Print
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back
                    </Button>
                </div>
            </div>

            {/* Date Selector */}
            <Card className="mb-6">
                <CardHeader>
                    <CardTitle>Select Date</CardTitle>
                </CardHeader>
                <CardContent>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className="w-[240px] justify-start text-left font-normal">
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {format(selectedDate, "PPP")}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar mode="single" selected={selectedDate} onSelect={(date) => date && setSelectedDate(date)} initialFocus />
                        </PopoverContent>
                    </Popover>
                </CardContent>
            </Card>

            {isLoading && (
                <div className="text-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                    <p className="mt-2">Loading report...</p>
                </div>
            )}

            {error && !isLoading && (
                <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {!isLoading && !error && reportData.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Cash Balances - {format(selectedDate, "MMMM dd, yyyy")}</CardTitle>
                        <CardDescription>Opening and closing cash balances by branch</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="rounded-md border overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Branch</TableHead>
                                        <TableHead className="text-right">Opening Balance</TableHead>
                                        <TableHead className="text-right">Received Amount</TableHead>
                                        <TableHead className="text-right">Deposit Amount</TableHead>
                                        <TableHead className="text-right">Closing Balance</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {reportData.map((entry) => (
                                        <TableRow key={entry.branch}>
                                            <TableCell className="font-medium">{entry.branch}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(entry.opening_balance)}</TableCell>
                                            <TableCell className="text-right text-green-600">+{formatCurrency(entry.received_amount)}</TableCell>
                                            <TableCell className="text-right text-red-600">-{formatCurrency(entry.deposit_amount)}</TableCell>
                                            <TableCell className="text-right font-bold">{formatCurrency(entry.closing_balance)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                                <TableFooter>
                                    <TableRow className="bg-muted/50">
                                        <TableCell className="font-bold">Total</TableCell>
                                        <TableCell className="text-right font-bold">{formatCurrency(totals.opening)}</TableCell>
                                        <TableCell className="text-right font-bold text-green-600">{formatCurrency(totals.received)}</TableCell>
                                        <TableCell className="text-right font-bold text-red-600">{formatCurrency(totals.deposited)}</TableCell>
                                        <TableCell className="text-right font-bold">{formatCurrency(totals.closing)}</TableCell>
                                    </TableRow>
                                </TableFooter>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            )}

            {!isLoading && !error && reportData.length === 0 && (
                <Card>
                    <CardContent className="text-center py-12">
                        <p className="text-muted-foreground">No data found for the selected date.</p>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}