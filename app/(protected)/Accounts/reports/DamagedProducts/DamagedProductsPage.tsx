// app/(protected)/Accounts/features/reports/pages/DamagedProductsPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { format, subDays, isAfter, parseISO } from "date-fns";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, ArrowLeft, RefreshCw, PackageX, Layers, Download } from "lucide-react";

// Types
import { DamagedProductSummary } from "../../types/account-types";

// Actions
import { getDamagedProducts } from "../../actions/account-actions";
import { getAllWarehouses } from "@/app/(protected)/Settings/warehouse/actions/Warehouseactions";

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(amount);
};

export default function DamagedProductsPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [reportData, setReportData] = useState<DamagedProductSummary | null>(null);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingWarehouses, setIsLoadingWarehouses] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filterError, setFilterError] = useState<string | null>(null);
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 30), "yyyy-MM-dd"));
    const [endDate, setEndDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
    const [selectedWarehouse, setSelectedWarehouse] = useState<string>("all");

    const canView = can("view_report");

    // Fetch warehouses
    useEffect(() => {
        const fetchWarehouses = async () => {
            setIsLoadingWarehouses(true);
            try {
                const data = await getAllWarehouses();
                setWarehouses(Array.isArray(data) ? data : []);
            } catch (err) {
                setError("Failed to load warehouses");
            } finally {
                setIsLoadingWarehouses(false);
            }
        };
        fetchWarehouses();
    }, []);

    const validateDates = () => {
        if (!startDate || !endDate) {
            setFilterError("Both start and end dates are required");
            return false;
        }
        if (isAfter(parseISO(startDate), parseISO(endDate))) {
            setFilterError("Start date cannot be after end date");
            return false;
        }
        setFilterError(null);
        return true;
    };

    const handleGenerateReport = useCallback(async () => {
        if (!validateDates()) return;
        if (!canView) {
            setError("You don't have permission to view this report");
            return;
        }

        setIsLoading(true);
        setError(null);
        try {
            const result = await getDamagedProducts({
                start_date: startDate,
                end_date: endDate,
                warehouse_id: selectedWarehouse !== "all" ? parseInt(selectedWarehouse) : undefined,
            });
            if ("error" in result) throw new Error(result.error);
            setReportData(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to generate report");
        } finally {
            setIsLoading(false);
        }
    }, [startDate, endDate, selectedWarehouse, canView]);

    useEffect(() => {
        if (!isLoadingWarehouses && canView) {
            handleGenerateReport();
        }
    }, [handleGenerateReport, isLoadingWarehouses, canView]);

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

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Damaged Products Report</h2>
                    <p className="text-muted-foreground text-sm">Analyze inventory loss due to damaged goods</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleExport} disabled={!reportData}>
                        <Download className="mr-2 h-4 w-4" /> Export
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back
                    </Button>
                </div>
            </div>

            {/* Filter Card */}
            <Card className="mb-6">
                <CardHeader>
                    <CardTitle>Report Filters</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap items-end gap-4">
                        <div className="flex-1 min-w-[180px]">
                            <label className="text-sm font-medium block mb-2">Start Date</label>
                            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                        </div>
                        <div className="flex-1 min-w-[180px]">
                            <label className="text-sm font-medium block mb-2">End Date</label>
                            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                        </div>
                        <div className="flex-1 min-w-[180px]">
                            <label className="text-sm font-medium block mb-2">Warehouse</label>
                            <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse} disabled={isLoadingWarehouses}>
                                <SelectTrigger>
                                    <SelectValue placeholder={isLoadingWarehouses ? "Loading..." : "All Warehouses"} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Warehouses</SelectItem>
                                    {warehouses.map((warehouse) => (
                                        <SelectItem key={warehouse.id} value={warehouse.id.toString()}>
                                            {warehouse.warehouse_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <Button onClick={handleGenerateReport} disabled={isLoading}>
                            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                            {isLoading ? "Loading..." : "Generate"}
                        </Button>
                    </div>
                    {filterError && (
                        <Alert variant="destructive" className="mt-4">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{filterError}</AlertDescription>
                        </Alert>
                    )}
                </CardContent>
            </Card>

            {isLoading && (
                <div className="text-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                    <p className="mt-2">Analyzing damage reports...</p>
                </div>
            )}

            {error && !isLoading && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {!isLoading && !error && reportData && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <PackageX className="h-5 w-5 text-destructive" />
                            Damaged Products Summary
                        </CardTitle>
                        <CardDescription>
                            Summary of inventory recorded as damaged between {reportData.start_date} and {reportData.end_date}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Card className="bg-red-50/50 dark:bg-red-950/20">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                                        <PackageX className="h-4 w-4 text-red-700" />
                                        Total Quantity Damaged
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-4xl font-bold text-red-700 dark:text-red-400">
                                        {reportData.total_quantity_damaged.toLocaleString()}
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1">Total units reported as damaged</p>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                                        <Layers className="h-4 w-4" />
                                        Distinct Products Affected
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-4xl font-bold">{reportData.distinct_products_damaged.toLocaleString()}</div>
                                    <p className="text-xs text-muted-foreground mt-1">Number of unique SKUs with damages</p>
                                </CardContent>
                            </Card>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}