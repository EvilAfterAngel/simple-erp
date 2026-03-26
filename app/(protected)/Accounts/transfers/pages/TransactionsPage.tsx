// app/(protected)/Accounts/features/transactions/pages/TransactionsPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Icons
import { Search, Loader2, Eye, Plus, Banknote, TrendingUp, TrendingDown, Calendar, X, RefreshCw } from "lucide-react";

// Types
import { Transaction } from "../../types/account-types";

// Actions
import { getTransactions, getAllPaymentTypes } from "../../actions/account-actions";
import { getAllBranches } from "@/app/(protected)/Settings/branch/actions/Branchactions";

// Components
import BankAdjustmentForm from "../components/BankAdjustmentForm";

const ITEMS_PER_PAGE = 20;
const TRANSACTION_TYPES = [
    { value: "sale", label: "Sale" },
    { value: "refund", label: "Refund" },
    { value: "supplier_payment", label: "Supplier Payment" },
    { value: "expense", label: "Expense" },
    { value: "income", label: "Income" },
    { value: "bank_charge", label: "Bank Charge" },
    { value: "bank_credit", label: "Bank Credit" },
    { value: "delivery_income", label: "Delivery Income" },
];

export default function TransactionsPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [branches, setBranches] = useState<any[]>([]);
    const [paymentTypes, setPaymentTypes] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingFilters, setIsLoadingFilters] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
    const [selectedBranch, setSelectedBranch] = useState<string>("all");
    const [selectedTransactionType, setSelectedTransactionType] = useState<string>("all");
    const [selectedPaymentType, setSelectedPaymentType] = useState<string>("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [activeTab, setActiveTab] = useState<"list" | "expense" | "income" | "adjustment">("list");

    const canView = can("view_transaction");
    const canCreate = can("add_transaction"); // Assuming this covers all creation forms

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Fetch filter data
    useEffect(() => {
        const fetchFilterData = async () => {
            setIsLoadingFilters(true);
            try {
                const [branchesData, paymentTypesData] = await Promise.all([getAllBranches(), getAllPaymentTypes()]);
                setBranches(Array.isArray(branchesData) ? branchesData : []);
                setPaymentTypes(Array.isArray(paymentTypesData) ? paymentTypesData : []);
            } catch (err) {
                setError("Failed to load filter data");
                console.error("Error fetching filter data:", err);
            } finally {
                setIsLoadingFilters(false);
            }
        };
        fetchFilterData();
    }, []);

    // Fetch transactions
    const fetchTransactions = useCallback(async () => {
        if (!canView) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            params.append("page", currentPage.toString());
            params.append("page_size", ITEMS_PER_PAGE.toString());
            if (debouncedSearchTerm) params.append("search", debouncedSearchTerm);
            if (selectedBranch && selectedBranch !== "all") params.append("branch", selectedBranch);
            if (selectedTransactionType && selectedTransactionType !== "all") params.append("transaction_type", selectedTransactionType);
            if (selectedPaymentType && selectedPaymentType !== "all") params.append("payment_type", selectedPaymentType);

            const data = await getTransactions(params);
            setTransactions(data.results);
            setTotalCount(data.count);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load transactions");
            console.error("Error fetching transactions:", err);
        } finally {
            setIsLoading(false);
        }
    }, [currentPage, debouncedSearchTerm, selectedBranch, selectedTransactionType, selectedPaymentType, canView]);

    useEffect(() => {
        fetchTransactions();
    }, [fetchTransactions]);

    useEffect(() => {
        // Reset to first page when any filter or search term changes
        setCurrentPage(1);
    }, [debouncedSearchTerm, selectedBranch, selectedTransactionType, selectedPaymentType]);

    const clearFilters = () => {
        setSearchTerm("");
        setSelectedBranch("all");
        setSelectedTransactionType("all");
        setSelectedPaymentType("all");
        setCurrentPage(1); // Also reset pagination on clear
    };

    const formatCurrency = (amount: string) => {
        return new Intl.NumberFormat("en-BD", {
            style: "currency",
            currency: "BDT",
            minimumFractionDigits: 2,
        }).format(parseFloat(amount));
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-BD", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    const getTransactionTypeVariant = (type: string): "default" | "secondary" | "destructive" | "outline" => {
        // Using a more explicit set of types for clarity
        const expenseLikeTypes = ["expense", "refund", "supplier_payment", "bank_charge"];
        const incomeLikeTypes = ["sale", "income", "bank_credit", "delivery_income"];

        if (expenseLikeTypes.includes(type)) {
            return "destructive";
        } else if (incomeLikeTypes.includes(type)) {
            return "default"; // You might want a 'success' or 'primary' variant here if available
        }
        return "secondary"; // Fallback for other types or unknown
    };

    // The logic for getDetailsText is confirmed to be correct as per the issue description.
    const getDetailsText = (transaction: Transaction): string => {
        if (typeof transaction.source_object_display === "string") {
            return transaction.source_object_display;
        }
        if (!transaction.source_object_display) {
            return transaction.notes || "No additional details";
        }
        const sourceObj = transaction.source_object_display as any;
        if (sourceObj && "invoice" in sourceObj && sourceObj.invoice) {
            if (typeof sourceObj.invoice === "object" && sourceObj.invoice !== null) {
                const invoice = sourceObj.invoice;
                if (invoice.invoice_number) return `Payment for Invoice #${invoice.invoice_number}`;
            } else if (typeof sourceObj.invoice === "number") {
                return `Payment for Invoice ID: ${sourceObj.invoice}`;
            }
        }
        if (sourceObj && "purchase_order" in sourceObj && sourceObj.purchase_order) {
            if (typeof sourceObj.purchase_order === "object" && sourceObj.purchase_order !== null) {
                const po = sourceObj.purchase_order;
                if (po.po_number) return `Payment for PO #${po.po_number}`;
            }
        }
        if (sourceObj && "name" in sourceObj && sourceObj.name) {
            return `Petty Cash: ${sourceObj.name}`;
        }
        if (transaction.notes) return transaction.notes;
        if (transaction.supplier_details) return `Supplier: ${transaction.supplier_details}`;
        return "No additional details";
    };

    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
    const startItem = totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0;
    const endItem = Math.min(currentPage * ITEMS_PER_PAGE, totalCount);

    const generatePageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5; // e.g., 1, 2, 3, 4, 5 or 1, ..., 4, 5, 6, ..., 10

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            // Always show first page
            pages.push(1);

            // Determine start and end for central block
            let startPage = Math.max(2, currentPage - Math.floor(maxVisiblePages / 2) + 1);
            let endPage = Math.min(totalPages - 1, currentPage + Math.floor(maxVisiblePages / 2) - 1);

            // Adjust if near beginning or end
            if (currentPage <= Math.ceil(maxVisiblePages / 2)) {
                endPage = maxVisiblePages - 1;
            } else if (currentPage > totalPages - Math.ceil(maxVisiblePages / 2)) {
                startPage = totalPages - maxVisiblePages + 2;
            }

            // Add leading ellipsis if needed
            if (startPage > 2) {
                pages.push("...");
            }

            // Add central pages
            for (let i = startPage; i <= endPage; i++) {
                pages.push(i);
            }

            // Add trailing ellipsis if needed
            if (endPage < totalPages - 1) {
                pages.push("...");
            }

            // Always show last page if not already in central block
            if (!pages.includes(totalPages)) {
                pages.push(totalPages);
            }
        }
        return pages;
    };

    if (!canView && activeTab === "list") {
        return (
            <div className="text-center py-12">
                <Alert variant="destructive">
                    <AlertDescription>You do not have permission to view transactions.</AlertDescription>
                </Alert>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="mb-6">
                <h2 className="text-2xl font-bold">Financial Transactions</h2>
                <p className="text-muted-foreground text-sm">View and manage all financial transactions</p>
            </div>

            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
                <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 mb-6"> {/* Adjusted grid cols for better responsiveness */}
                    <TabsTrigger value="list" className="flex items-center gap-2">
                        <Eye className="h-4 w-4" /> Transaction Log
                    </TabsTrigger>
                    {canCreate && (
                        <>
                            <TabsTrigger value="adjustment" className="flex items-center gap-2">
                                <Banknote className="h-4 w-4" /> Bank Adjustment
                            </TabsTrigger>
                        </>
                    )}
                </TabsList>

                {/* Transaction List Tab */}
                <TabsContent value="list">
                    <Card>
                        <CardHeader>
                            <CardTitle>Transaction Log</CardTitle>
                            <CardDescription>View and filter all transaction records</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {/* Filters */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
                                <div className="relative">
                                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search transactions..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-8"
                                        disabled={isLoadingFilters}
                                    />
                                </div>
                                <Select value={selectedBranch} onValueChange={setSelectedBranch} disabled={isLoadingFilters}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Branch" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Branches</SelectItem>
                                        {branches.map((branch) => (
                                            <SelectItem key={branch.id} value={branch.id.toString()}>
                                                {branch.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Select value={selectedTransactionType} onValueChange={setSelectedTransactionType} disabled={isLoadingFilters}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Types</SelectItem>
                                        {TRANSACTION_TYPES.map((type) => (
                                            <SelectItem key={type.value} value={type.value}>
                                                {type.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Select value={selectedPaymentType} onValueChange={setSelectedPaymentType} disabled={isLoadingFilters}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Payment Type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Payment Types</SelectItem>
                                        {paymentTypes.map((pt) => (
                                            <SelectItem key={pt.id} value={pt.id.toString()}>
                                                {pt.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Button variant="outline" onClick={clearFilters} className="w-full" disabled={isLoadingFilters && (searchTerm === "" && selectedBranch === "all" && selectedTransactionType === "all" && selectedPaymentType === "all")}>
                                    <X className="mr-2 h-4 w-4" /> Clear Filters
                                </Button>
                            </div>

                            {/* Transactions Table */}
                            <div className="rounded-md border overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Branch</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Details</TableHead>
                                            <TableHead className="text-right">Amount</TableHead>
                                            <TableHead>User</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {isLoading ? (
                                            <TableRow>
                                                <TableCell colSpan={7} className="text-center py-8">
                                                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                                                    <p className="text-sm text-muted-foreground mt-2">Loading transactions...</p>
                                                </TableCell>
                                            </TableRow>
                                        ) : error ? (
                                            <TableRow>
                                                <TableCell colSpan={7} className="text-center py-8 text-destructive">
                                                    <Alert variant="destructive">
                                                        <AlertDescription>{error}</AlertDescription>
                                                    </Alert>
                                                </TableCell>
                                            </TableRow>
                                        ) : transactions.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                                    No transactions found.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            transactions.map((transaction) => (
                                                <TableRow
                                                    key={transaction.id}
                                                    className="cursor-pointer hover:bg-muted/50"
                                                    onClick={() => router.push(`/Accounts/transactions/${transaction.id}`)}
                                                >
                                                    <TableCell className="whitespace-nowrap">{formatDate(transaction.date)}</TableCell>
                                                    <TableCell>{transaction.branch?.name || "N/A"}</TableCell>
                                                    <TableCell>
                                                        <Badge variant={getTransactionTypeVariant(transaction.transaction_type)} className="capitalize">
                                                            {transaction.transaction_type.replace(/_/g, " ")}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="max-w-xs truncate">{getDetailsText(transaction)}</TableCell>
                                                    <TableCell className="font-medium text-right">{formatCurrency(transaction.amount)}</TableCell>
                                                    <TableCell>{transaction.user?.email || "-"}</TableCell>
                                                    <TableCell className="text-right">
                                                        <Button variant="ghost" size="sm" onClick={(e) => {
                                                            e.stopPropagation(); // Prevent row click from triggering
                                                            router.push(`/Accounts/transactions/${transaction.id}`);
                                                        }}>
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4">
                                    <div className="text-sm text-muted-foreground">
                                        Showing {startItem}-{endItem} of {totalCount} transactions
                                    </div>
                                    <Pagination>
                                        <PaginationContent>
                                            <PaginationItem>
                                                <PaginationPrevious
                                                    href="#"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        if (currentPage > 1) setCurrentPage(prev => prev - 1);
                                                    }}
                                                    className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                                />
                                            </PaginationItem>
                                            {generatePageNumbers().map((page, index) => (
                                                <PaginationItem key={index}>
                                                    {page === "..." ? (
                                                        <span className="px-4 py-2">...</span>
                                                    ) : (
                                                        <PaginationLink
                                                            href="#"
                                                            isActive={currentPage === page}
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                setCurrentPage(page as number);
                                                            }}
                                                        >
                                                            {page}
                                                        </PaginationLink>
                                                    )}
                                                </PaginationItem>
                                            ))}
                                            <PaginationItem>
                                                <PaginationNext
                                                    href="#"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        if (currentPage < totalPages) setCurrentPage(prev => prev + 1);
                                                    }}
                                                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                                />
                                            </PaginationItem>
                                        </PaginationContent>
                                    </Pagination>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Bank Adjustment Tab */}
                {canCreate && (
                    <TabsContent value="adjustment">
                        <BankAdjustmentForm branches={branches} onSuccess={() => {
                            setActiveTab("list");
                            fetchTransactions(); // Re-fetch transactions to show the new one
                        }} />
                    </TabsContent>
                )}
            </Tabs>
        </div>
    );
}