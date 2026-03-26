// app/(protected)/Accounts/features/reports/pages/LedgerReportPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { format } from "date-fns";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Search, AlertCircle, ArrowLeft, User, Warehouse, X, Phone, MapPin } from "lucide-react";

// Types
import { CustomerLedgerReport, SupplierLedgerReport, LedgerDetailEntry } from "../../types/account-types";

// Actions
import { getCustomerLedger, getSupplierLedger } from "../../actions/account-actions";
import { getCustomers } from "@/app/(protected)/Sale/customers/actions/customers";
import { getAllSuppliers } from "@/app/(protected)/Inventory/supplier/actions/Supplieractions";

const formatCurrency = (amount: string | number) => {
    const num = typeof amount === "string" ? parseFloat(amount) : amount;
    return new Intl.NumberFormat("en-BD", {
        style: "currency",
        currency: "BDT",
        minimumFractionDigits: 2,
    }).format(num);
};

const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-BD", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

export default function LedgerReportPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [activeTab, setActiveTab] = useState<"customer" | "supplier">("customer");
    const [ledgerReport, setLedgerReport] = useState<CustomerLedgerReport | SupplierLedgerReport | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Customer search
    const [customerSearchTerm, setCustomerSearchTerm] = useState("");
    const [customerSearchResults, setCustomerSearchResults] = useState<any[]>([]);
    const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
    const [selectedCustomerName, setSelectedCustomerName] = useState("");

    // Supplier search
    const [supplierSearchTerm, setSupplierSearchTerm] = useState("");
    const [supplierSearchResults, setSupplierSearchResults] = useState<any[]>([]);
    const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(null);
    const [selectedSupplierName, setSelectedSupplierName] = useState("");

    const canView = can("view_report");

    // Customer search
    useEffect(() => {
        const searchCustomers = async () => {
            if (customerSearchTerm.trim().length < 2) {
                setCustomerSearchResults([]);
                return;
            }
            try {
                const response = await getCustomers({ search: customerSearchTerm, page_size: 10 });
                setCustomerSearchResults(response.results);
            } catch (err) {
                console.error("Failed to search customers:", err);
            }
        };
        const timer = setTimeout(searchCustomers, 300);
        return () => clearTimeout(timer);
    }, [customerSearchTerm]);

    // Supplier search
    useEffect(() => {
        const searchSuppliers = async () => {
            if (supplierSearchTerm.trim().length < 2) {
                setSupplierSearchResults([]);
                return;
            }
            try {
                const params = new URLSearchParams({ search: supplierSearchTerm, limit: "10" });
                const response: any = await getAllSuppliers(params);
                // Handle both array and paginated response formats
                const suppliers = Array.isArray(response) ? response : (response?.results || []);
                setSupplierSearchResults(suppliers);
            } catch (err) {
                console.error("Failed to search suppliers:", err);
            }
        };
        const timer = setTimeout(searchSuppliers, 300);
        return () => clearTimeout(timer);
    }, [supplierSearchTerm]);

    const fetchCustomerLedger = useCallback(async () => {
        if (!selectedCustomerId) return;
        setIsLoading(true);
        setError(null);
        try {
            const result = await getCustomerLedger(selectedCustomerId);
            if ("error" in result) throw new Error(result.error);
            setLedgerReport(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load customer ledger");
        } finally {
            setIsLoading(false);
        }
    }, [selectedCustomerId]);

    const fetchSupplierLedger = useCallback(async () => {
        if (!selectedSupplierId) return;
        setIsLoading(true);
        setError(null);
        try {
            const result = await getSupplierLedger(selectedSupplierId);
            if ("error" in result) throw new Error(result.error);
            setLedgerReport(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load supplier ledger");
        } finally {
            setIsLoading(false);
        }
    }, [selectedSupplierId]);

    useEffect(() => {
        if (activeTab === "customer" && selectedCustomerId) {
            fetchCustomerLedger();
        } else if (activeTab === "supplier" && selectedSupplierId) {
            fetchSupplierLedger();
        }
    }, [activeTab, selectedCustomerId, selectedSupplierId, fetchCustomerLedger, fetchSupplierLedger]);

    const handleClearCustomer = () => {
        setSelectedCustomerId(null);
        setSelectedCustomerName("");
        setCustomerSearchTerm("");
        setLedgerReport(null);
    };

    const handleClearSupplier = () => {
        setSelectedSupplierId(null);
        setSelectedSupplierName("");
        setSupplierSearchTerm("");
        setLedgerReport(null);
    };

    if (!canView) {
        return (
            <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                <p className="text-muted-foreground">You don't have permission to view ledger reports.</p>
                <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                </Button>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Ledger Reports</h2>
                    <p className="text-muted-foreground text-sm">View detailed transaction history for customers and suppliers</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
            </div>

            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                    <TabsTrigger value="customer">Customer Ledger</TabsTrigger>
                    <TabsTrigger value="supplier">Supplier Ledger</TabsTrigger>
                </TabsList>

                {/* Customer Ledger Tab */}
                <TabsContent value="customer">
                    <Card className="mb-6">
                        <CardHeader>
                            <CardTitle>Select Customer</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search by name or phone..."
                                    value={selectedCustomerName || customerSearchTerm}
                                    onChange={(e) => {
                                        setCustomerSearchTerm(e.target.value);
                                        if (selectedCustomerId) handleClearCustomer();
                                    }}
                                    className="pl-10 pr-12"
                                    readOnly={!!selectedCustomerId}
                                />
                                {selectedCustomerId && (
                                    <Badge
                                        variant="secondary"
                                        className="absolute right-2 top-1/2 transform -translate-y-1/2 cursor-pointer"
                                        onClick={handleClearCustomer}
                                    >
                                        {selectedCustomerName} <X className="ml-1 h-3 w-3" />
                                    </Badge>
                                )}
                                {customerSearchTerm && !selectedCustomerId && customerSearchResults.length > 0 && (
                                    <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto mt-1">
                                        {customerSearchResults.map((customer) => (
                                            <div
                                                key={customer.id}
                                                className="p-3 hover:bg-muted cursor-pointer border-b last:border-b-0"
                                                onClick={() => {
                                                    setSelectedCustomerId(customer.id);
                                                    setSelectedCustomerName(customer.customer_name);
                                                    setCustomerSearchTerm("");
                                                    setCustomerSearchResults([]);
                                                }}
                                            >
                                                <p className="font-medium">{customer.customer_name}</p>
                                                <p className="text-sm text-muted-foreground">Phone: {customer.phone_number1}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {isLoading && (
                        <div className="text-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                            <p className="mt-2">Loading ledger...</p>
                        </div>
                    )}

                    {error && !isLoading && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {!isLoading && !error && ledgerReport && activeTab === "customer" && (
                        <CustomerLedgerView report={ledgerReport as CustomerLedgerReport} />
                    )}
                </TabsContent>

                {/* Supplier Ledger Tab */}
                <TabsContent value="supplier">
                    <Card className="mb-6">
                        <CardHeader>
                            <CardTitle>Select Supplier</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search by name..."
                                    value={selectedSupplierName || supplierSearchTerm}
                                    onChange={(e) => {
                                        setSupplierSearchTerm(e.target.value);
                                        if (selectedSupplierId) handleClearSupplier();
                                    }}
                                    className="pl-10 pr-12"
                                    readOnly={!!selectedSupplierId}
                                />
                                {selectedSupplierId && (
                                    <Badge
                                        variant="secondary"
                                        className="absolute right-2 top-1/2 transform -translate-y-1/2 cursor-pointer"
                                        onClick={handleClearSupplier}
                                    >
                                        {selectedSupplierName} <X className="ml-1 h-3 w-3" />
                                    </Badge>
                                )}
                                {supplierSearchTerm && !selectedSupplierId && supplierSearchResults.length > 0 && (
                                    <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto mt-1">
                                        {supplierSearchResults.map((supplier) => (
                                            <div
                                                key={supplier.id}
                                                className="p-3 hover:bg-muted cursor-pointer border-b last:border-b-0"
                                                onClick={() => {
                                                    setSelectedSupplierId(supplier.id);
                                                    setSelectedSupplierName(supplier.supplier_name);
                                                    setSupplierSearchTerm("");
                                                    setSupplierSearchResults([]);
                                                }}
                                            >
                                                <p className="font-medium">{supplier.supplier_name}</p>
                                                <p className="text-sm text-muted-foreground">Phone: {supplier.supplier_telephone_number}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {isLoading && (
                        <div className="text-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                            <p className="mt-2">Loading ledger...</p>
                        </div>
                    )}

                    {error && !isLoading && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {!isLoading && !error && ledgerReport && activeTab === "supplier" && (
                        <SupplierLedgerView report={ledgerReport as SupplierLedgerReport} />
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}

function CustomerLedgerView({ report }: { report: CustomerLedgerReport }) {
    const isCredit = parseFloat(report.calculated_final_balance_from_ledger) < 0;

    return (
        <div className="space-y-6">
            {/* Customer Info Card */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <User className="h-5 w-5" />
                        Customer Information
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Customer Name</p>
                            <p className="text-lg font-semibold">{report.customer_name}</p>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Account Status</p>
                            <Badge variant={isCredit ? "default" : "secondary"}>
                                {isCredit ? "Credit Balance" : "Debit Balance"}
                            </Badge>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Purchased</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(report.maintained_total_sales_amount)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">{formatCurrency(report.maintained_total_paid_by_customer)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Current Due</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${parseFloat(report.maintained_current_due_balance) > 0 ? "text-red-600" : "text-green-600"}`}>
                            {formatCurrency(report.maintained_current_due_balance)}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Final Balance</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${isCredit ? "text-green-600" : "text-red-600"}`}>
                            {formatCurrency(Math.abs(parseFloat(report.calculated_final_balance_from_ledger)))}
                            {isCredit ? " CR" : " DR"}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Transactions Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Transaction Details</CardTitle>
                    <CardDescription>All transactions for this customer</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Document</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead className="text-right">Debit</TableHead>
                                    <TableHead className="text-right">Credit</TableHead>
                                    <TableHead className="text-right">Balance</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {report.ledger_details.map((entry, index) => {
                                    const debit = parseFloat(entry.debit);
                                    const credit = parseFloat(entry.credit);
                                    const balance = parseFloat(entry.running_balance);
                                    return (
                                        <TableRow key={index}>
                                            <TableCell className="whitespace-nowrap">{formatDate(entry.timestamp)}</TableCell>
                                            <TableCell>
                                                <Badge variant={entry.transaction_type === "purchased" ? "default" : "secondary"} className="capitalize">
                                                    {entry.transaction_type}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="font-mono">{entry.invoice_number || `TX-${entry.reference_id}`}</TableCell>
                                            <TableCell className="max-w-xs truncate">{entry.description}</TableCell>
                                            <TableCell className="text-right">{debit > 0 ? formatCurrency(debit) : "-"}</TableCell>
                                            <TableCell className="text-right">{credit > 0 ? formatCurrency(credit) : "-"}</TableCell>
                                            <TableCell className={`text-right font-semibold ${balance < 0 ? "text-green-600" : "text-red-600"}`}>
                                                {formatCurrency(Math.abs(balance))}
                                                {balance < 0 ? " CR" : " DR"}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

function SupplierLedgerView({ report }: { report: SupplierLedgerReport }) {
    const weOweSupplier = parseFloat(report.calculated_final_balance_from_ledger) < 0;

    return (
        <div className="space-y-6">
            {/* Supplier Info Card */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Warehouse className="h-5 w-5" />
                        Supplier Information
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Supplier Name</p>
                            <p className="text-lg font-semibold">{report.supplier_name}</p>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Account Status</p>
                            <Badge variant={weOweSupplier ? "destructive" : "default"}>
                                {weOweSupplier ? "We Owe Supplier" : "Supplier Owes Us"}
                            </Badge>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Purchased</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(report.maintained_total_purchased)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-600">{formatCurrency(report.maintained_total_paid)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Due</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">{formatCurrency(report.maintained_total_due)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Net Balance</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${weOweSupplier ? "text-red-600" : "text-green-600"}`}>
                            {formatCurrency(Math.abs(parseFloat(report.calculated_final_balance_from_ledger)))}
                            {weOweSupplier ? " (Payable)" : " (Receivable)"}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Transactions Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Transaction Details</CardTitle>
                    <CardDescription>All transactions for this supplier</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>PO #</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead className="text-right">Debit</TableHead>
                                    <TableHead className="text-right">Credit</TableHead>
                                    <TableHead className="text-right">Balance</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {report.ledger_details.map((entry, index) => {
                                    const debit = parseFloat(entry.debit);
                                    const credit = parseFloat(entry.credit);
                                    const balance = parseFloat(entry.running_balance);
                                    return (
                                        <TableRow key={index}>
                                            <TableCell className="whitespace-nowrap">{formatDate(entry.timestamp)}</TableCell>
                                            <TableCell>
                                                <Badge variant={entry.transaction_type === "purchased" ? "default" : "secondary"} className="capitalize">
                                                    {entry.transaction_type === "purchased" ? "Bill/Purchase" : "Payment Out"}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="font-mono">{entry.po_number || `TX-${entry.reference_id}`}</TableCell>
                                            <TableCell className="max-w-xs truncate">{entry.description}</TableCell>
                                            <TableCell className="text-right">{debit > 0 ? formatCurrency(debit) : "-"}</TableCell>
                                            <TableCell className="text-right">{credit > 0 ? formatCurrency(credit) : "-"}</TableCell>
                                            <TableCell className={`text-right font-semibold ${balance < 0 ? "text-red-600" : "text-green-600"}`}>
                                                {formatCurrency(Math.abs(balance))}
                                                {balance < 0 ? " (Payable)" : " (Receivable)"}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}