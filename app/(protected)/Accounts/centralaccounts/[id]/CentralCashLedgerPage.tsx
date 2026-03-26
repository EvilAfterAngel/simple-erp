// app\(protected)\Accounts\centralaccounts\[id]\CentralCashLedgerPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { format, parseISO } from "date-fns";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Loader2, ArrowLeft, Eye, X } from "lucide-react";
import { CentralCash } from "../../types/account-types";
import { getCentralCashes, getCentralCashLedger } from "../../actions/account-actions";
import { formatCurrency, formatDate, formatTime } from "@/lib/utils/utils";


const ITEMS_PER_PAGE = 20;

interface LedgerEntry {
    id: string;
    date: string;
    type: string;
    amount: number;
    summary: string;
}

export default function CentralCashLedgerPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [accounts, setAccounts] = useState<CentralCash[]>([]);
    const [selectedAccount, setSelectedAccount] = useState<CentralCash | null>(null);
    const [entries, setEntries] = useState<LedgerEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingEntries, setIsLoadingEntries] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [hasNext, setHasNext] = useState(false);
    const [hasPrevious, setHasPrevious] = useState(false);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    const canView = can("view_report");

    // Fetch available central cash accounts
    useEffect(() => {
        const fetchAccounts = async () => {
            setIsLoading(true);
            try {
                const data = await getCentralCashes();
                setAccounts(data.results);
                if (data.results.length > 0) {
                    setSelectedAccount(data.results[0]);
                }
            } catch (err) {
                setError("Failed to load central cash accounts");
            } finally {
                setIsLoading(false);
            }
        };
        fetchAccounts();
    }, []);

    // Fetch ledger entries when account or filters change
    const fetchLedger = useCallback(async () => {
        if (!selectedAccount) return;

        setIsLoadingEntries(true);
        try {
            const data = await getCentralCashLedger(selectedAccount.id, currentPage, {
                start_date: startDate || undefined,
                end_date: endDate || undefined,
            });
            setEntries(data.results);
            setTotalCount(data.count);
            setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
            setHasNext(!!data.next);
            setHasPrevious(!!data.previous);
        } catch (err) {
            setError("Failed to load ledger entries");
        } finally {
            setIsLoadingEntries(false);
        }
    }, [selectedAccount, currentPage, startDate, endDate]);

    useEffect(() => {
        if (selectedAccount) {
            fetchLedger();
        }
    }, [selectedAccount, fetchLedger]);

    const handleViewDetail = async (transactionId: string) => {
        if (!selectedAccount) return;
        router.push(`/Accounts/centralaccounts/${selectedAccount.id}/${transactionId}`);
    };

    const clearFilters = () => {
        setStartDate("");
        setEndDate("");
        setCurrentPage(1);
    };

    const handlePageChange = (page: number) => {
        if (page >= 1 && page <= totalPages) {
            setCurrentPage(page);
        }
    };

    const generatePageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5;
        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) pages.push(i);
        } else {
            pages.push(1);
            let start = Math.max(2, currentPage - 1);
            let end = Math.min(totalPages - 1, currentPage + 1);
            if (currentPage <= 2) end = 4;
            if (currentPage >= totalPages - 1) start = totalPages - 3;
            if (start > 2) pages.push("...");
            for (let i = start; i <= end; i++) pages.push(i);
            if (end < totalPages - 1) pages.push("...");
            if (totalPages > 1) pages.push(totalPages);
        }
        return pages;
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

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Central Cash Ledger</h2>
                    <p className="text-muted-foreground text-sm">View transaction history for central cash accounts</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
            </div>

            {/* Account Selector */}
            <Card className="mb-6">
                <CardHeader>
                    <CardTitle>Select Account</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {accounts.map((account) => (
                            <div
                                key={account.id}
                                className={`p-4 border rounded-lg cursor-pointer transition-all ${selectedAccount?.id === account.id
                                    ? "border-primary bg-primary/5 shadow-md"
                                    : "hover:border-primary/50 hover:bg-muted/30"
                                    }`}
                                onClick={() => setSelectedAccount(account)}
                            >
                                <p className="font-semibold">{account.name}</p>
                                <p className="text-sm text-muted-foreground">{account.location}</p>
                                <p className="text-lg font-bold mt-2">{formatCurrency(parseFloat(account.balance))}</p>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {selectedAccount && (
                <>
                    {/* Date Filters */}
                    <Card className="mb-6">
                        <CardHeader>
                            <CardTitle>Filter by Date</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap gap-4 items-end">
                                <div className="flex-1 min-w-[180px]">
                                    <label className="text-sm font-medium block mb-2">Start Date</label>
                                    <Input
                                        type="date"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                    />
                                </div>
                                <div className="flex-1 min-w-[180px]">
                                    <label className="text-sm font-medium block mb-2">End Date</label>
                                    <Input
                                        type="date"
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                    />
                                </div>
                                <Button variant="outline" onClick={clearFilters}>
                                    <X className="mr-2 h-4 w-4" /> Clear Filters
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Ledger Table */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Transaction History - {selectedAccount.name}</CardTitle>
                            <CardDescription>
                                {startDate && endDate
                                    ? `${format(parseISO(startDate), "MMM dd, yyyy")} to ${format(parseISO(endDate), "MMM dd, yyyy")}`
                                    : "Full history"}
                                {totalCount > 0 && ` • ${totalCount} transactions`}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Time</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Summary</TableHead>
                                            <TableHead className="text-right">Amount</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {isLoadingEntries ? (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center py-12">
                                                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                                                    <p className="text-sm text-muted-foreground mt-2">Loading transactions...</p>
                                                </TableCell>
                                            </TableRow>
                                        ) : error ? (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center py-8 text-destructive">
                                                    {error}
                                                </TableCell>
                                            </TableRow>
                                        ) : entries.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                                    No transactions found for this period.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            entries.map((entry) => {
                                                const isPositive = entry.amount >= 0;
                                                return (
                                                    <TableRow key={entry.id} className="hover:bg-muted/30">
                                                        <TableCell className="whitespace-nowrap font-medium">
                                                            {formatDate(entry.date)}
                                                        </TableCell>
                                                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                                                            {formatTime(entry.date)}
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge
                                                                variant={isPositive ? "default" : "destructive"}
                                                                className="capitalize"
                                                            >
                                                                {entry.type.replace(/_/g, " ")}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="max-w-md truncate">{entry.summary}</TableCell>
                                                        <TableCell className={`text-right font-bold ${isPositive ? "text-green-600" : "text-red-600"}`}>
                                                            {isPositive ? "+" : "-"}
                                                            {formatCurrency(entry.amount)}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => handleViewDetail(entry.id)}
                                                            >
                                                                <Eye className="h-4 w-4" />
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })
                                        )}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4 pt-4 border-t">
                                    <div className="text-sm text-muted-foreground">
                                        Page {currentPage} of {totalPages} ({totalCount} transactions)
                                    </div>
                                    <Pagination>
                                        <PaginationContent>
                                            <PaginationItem>
                                                <PaginationPrevious
                                                    href="#"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        if (hasPrevious) handlePageChange(currentPage - 1);
                                                    }}
                                                    className={!hasPrevious ? "pointer-events-none opacity-50" : "cursor-pointer"}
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
                                                                handlePageChange(page as number);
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
                                                        if (hasNext) handlePageChange(currentPage + 1);
                                                    }}
                                                    className={!hasNext ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                                />
                                            </PaginationItem>
                                        </PaginationContent>
                                    </Pagination>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    );
}