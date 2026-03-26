//app\(protected)\Accounts\centralaccounts\[id]\[transactionId]\CentralCashLedgerTransactionPage.tsx
"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

// Icons
import {
    ArrowLeft,
    ArrowRightLeft,
    Calendar,
    User,
    Building2,
    FileText,
    RefreshCw,
    AlertCircle,
    DollarSign,
    Landmark,
    SendHorizontal,
    Download,
    Printer,
} from "lucide-react";
import { getCentralCashLedgerDetail } from "@/app/(protected)/Accounts/actions/account-actions";
import { formatCurrency, formatDate } from "@/lib/utils/utils";


// Types
interface TransactionDetail {
    id: number;
    branch: number;
    branch_name: string;
    user: string;
    date: string;
    amount: string;
    from_account_id: number;
    from_account_type: string;
    from_account_display: string;
    to_account_id: number;
    to_account_type: string;
    to_account_display: string;
    notes: string;
    type: string;
}


const getAccountTypeLabel = (type: string) => {
    const typeMap: Record<string, string> = {
        centralcash: "Central Cash",
        pettycashaccount: "Petty Cash",
        bankaccount: "Bank Account",
        mfsaccount: "MFS Account",
        cashaccount: "Cash Account",
        capital_deposit: "Capital Deposit", // Add this
        capital_withdrawal: "Capital Withdrawal", // Add this if needed
        // Add any other transaction types that might appear
    };

    // Return mapped value if exists, otherwise format the type string
    if (typeMap[type]) {
        return typeMap[type];
    }

    // Only call replace if type is a string
    return typeof type === 'string'
        ? type.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())
        : type;
};

const getTransactionTypeBadge = (type: string) => {
    if (type === "transfer_out") {
        return <Badge variant="destructive" className="bg-orange-500 hover:bg-orange-600">Transfer Out</Badge>;
    } else if (type === "transfer_in") {
        return <Badge variant="default" className="bg-green-500 hover:bg-green-600">Transfer In</Badge>;
    }
    return <Badge variant="secondary">{type}</Badge>;
};

export default function CentralCashLedgerTransactionPage() {
    const { can, loading: authLoading } = useAuth();
    const router = useRouter();
    const params = useParams();
    const accountId = params.id as string; // Using 'id' to match the route
    const transactionId = params.transactionId as string;

    const [transaction, setTransaction] = useState<TransactionDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const canView = can("view_transaction");

    const fetchTransactionDetail = async () => {
        setLoading(true);
        try {
            const data = await getCentralCashLedgerDetail(parseInt(accountId), transactionId);
            setTransaction(data);
        } catch (error) {
            console.error("Failed to fetch transaction detail:", error);
            toast.error("Failed to load transaction details");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        if (!authLoading && canView) {
            fetchTransactionDetail();
        }
    }, [authLoading, canView, accountId, transactionId]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchTransactionDetail();
    };

    const handlePrint = () => {
        window.print();
    };

    const handleDownload = () => {
        if (transaction) {
            const dataStr = JSON.stringify(transaction, null, 2);
            const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
            const exportFileDefaultName = `transaction_${transaction.id}_${new Date().toISOString().split('T')[0]}.json`;

            const linkElement = document.createElement('a');
            linkElement.setAttribute('href', dataUri);
            linkElement.setAttribute('download', exportFileDefaultName);
            linkElement.click();
            toast.success("Transaction exported successfully");
        }
    };

    if (authLoading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
        );
    }

    if (!canView) {
        return (
            <div className="flex flex-1 items-center justify-center p-4">
                <Card className="w-full max-w-md">
                    <CardContent className="pt-6">
                        <div className="text-center">
                            <div className="p-3 bg-destructive/10 rounded-full w-fit mx-auto mb-4">
                                <AlertCircle className="h-12 w-12 text-destructive" />
                            </div>
                            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
                            <p className="text-muted-foreground mb-4">
                                You do not have permission to view transaction details.
                            </p>
                            <Button asChild variant="outline">
                                <Link href={`/Accounts/centralaccounts/${accountId}`}>
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Back to Ledger
                                </Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="w-full min-h-screen bg-background">
                <div className="bg-background border-b sticky top-0 z-10">
                    <div className="px-3 md:px-6 py-3 md:py-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <Skeleton className="h-8 w-48 mb-2" />
                                <Skeleton className="h-4 w-64" />
                            </div>
                            <Skeleton className="h-9 w-24 rounded-full" />
                        </div>
                    </div>
                </div>
                <div className="p-3 md:p-6">
                    <div className="max-w-4xl mx-auto">
                        <Card>
                            <CardHeader>
                                <Skeleton className="h-6 w-32 mb-2" />
                                <Skeleton className="h-4 w-48" />
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <Skeleton className="h-24 w-full" />
                                    <Skeleton className="h-24 w-full" />
                                </div>
                                <Skeleton className="h-px w-full" />
                                <div className="space-y-3">
                                    <Skeleton className="h-5 w-32" />
                                    <Skeleton className="h-16 w-full" />
                                </div>
                                <div className="flex justify-end gap-2">
                                    <Skeleton className="h-9 w-24" />
                                    <Skeleton className="h-9 w-24" />
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        );
    }

    if (!transaction) {
        return (
            <div className="flex flex-1 items-center justify-center p-4">
                <Card className="w-full max-w-md">
                    <CardContent className="pt-6">
                        <div className="text-center">
                            <div className="p-3 bg-muted rounded-full w-fit mx-auto mb-4">
                                <AlertCircle className="h-12 w-12 text-muted-foreground" />
                            </div>
                            <h2 className="text-xl font-semibold mb-2">Transaction Not Found</h2>
                            <p className="text-muted-foreground mb-4">
                                The transaction you're looking for doesn't exist or has been removed.
                            </p>
                            <Button asChild variant="outline">
                                <Link href={`/Accounts/centralaccounts/${accountId}`}>
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Back to Ledger
                                </Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const isTransferOut = transaction.type === "transfer_out";
    const amount = parseFloat(transaction.amount);

    return (
        <div className="w-full min-h-screen bg-background">
            {/* Header */}
            <div className="bg-background border-b sticky top-0 z-10 print:border-none print:bg-white">
                <div className="px-3 md:px-6 py-3 md:py-4">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => router.back()}
                                className="rounded-full h-8 w-8 p-0"
                            >
                                <ArrowLeft className="h-4 w-4" />
                            </Button>
                            <div>
                                <h1 className="text-lg md:text-2xl font-bold tracking-tight flex items-center gap-2">
                                    <Landmark className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                                    Transaction Details
                                </h1>
                                <p className="text-xs md:text-sm text-muted-foreground">
                                    View detailed information about this transfer transaction
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleRefresh}
                                disabled={refreshing}
                                className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm print:hidden"
                            >
                                <RefreshCw className={`h-3.5 w-3.5 md:mr-2 ${refreshing ? "animate-spin" : ""}`} />
                                <span className="hidden md:inline">Refresh</span>
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handlePrint}
                                className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm print:hidden"
                            >
                                <Printer className="h-3.5 w-3.5 md:mr-2" />
                                <span className="hidden md:inline">Print</span>
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleDownload}
                                className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm print:hidden"
                            >
                                <Download className="h-3.5 w-3.5 md:mr-2" />
                                <span className="hidden md:inline">Export</span>
                            </Button>
                        </div>
                    </div>

                    {/* Navigation Breadcrumb */}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground print:hidden">
                        <Link href="/Accounts" className="hover:text-primary transition-colors">
                            Accounts
                        </Link>
                        <span>/</span>
                        <Link href={`/Accounts/centralaccounts/${accountId}`} className="hover:text-primary transition-colors">
                            Central Cash Ledger
                        </Link>
                        <span>/</span>
                        <span className="text-foreground font-medium">Transaction #{transaction.id}</span>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="p-3 md:p-6">
                <div className="max-w-4xl mx-auto">
                    {/* Transaction Card */}
                    <Card className="print:shadow-none print:border">
                        <CardHeader className="print:pb-2">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <SendHorizontal className="h-4 w-4 text-muted-foreground" />
                                        <CardTitle className="text-base md:text-lg">Transfer Transaction</CardTitle>
                                    </div>
                                    <CardDescription>
                                        Transaction ID: #{transaction.id}
                                    </CardDescription>
                                </div>
                                <div className="flex items-center gap-2">
                                    {getTransactionTypeBadge(transaction.type)}
                                    <Badge variant="outline" className="gap-1">
                                        <FileText className="h-3 w-3" />
                                        {transaction.type === "transfer_out" ? "Debit" : "Credit"}
                                    </Badge>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* Amount Section */}
                            <div className={`p-4 rounded-lg text-center ${isTransferOut
                                ? "bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800"
                                : "bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800"
                                }`}>
                                <p className="text-sm text-muted-foreground mb-1">
                                    {isTransferOut ? "Amount Debited" : "Amount Credited"}
                                </p>
                                <p className={`text-3xl md:text-4xl font-bold ${isTransferOut
                                    ? "text-orange-600 dark:text-orange-400"
                                    : "text-green-600 dark:text-green-400"
                                    }`}>
                                    {formatCurrency(amount)}
                                </p>
                            </div>

                            {/* Transfer Details Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* From Account */}
                                <div className="space-y-2 p-3 bg-muted/30 rounded-lg">
                                    <div className="flex items-center gap-2 text-muted-foreground">
                                        <ArrowLeft className="h-4 w-4 text-red-500" />
                                        <span className="text-xs font-medium">FROM ACCOUNT</span>
                                    </div>
                                    <p className="font-semibold text-sm md:text-base">{transaction.from_account_display}</p>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <Badge variant="secondary" className="text-xs">
                                            {getAccountTypeLabel(transaction.from_account_type)}
                                        </Badge>
                                        <span>ID: {transaction.from_account_id}</span>
                                    </div>
                                </div>

                                {/* To Account */}
                                <div className="space-y-2 p-3 bg-muted/30 rounded-lg">
                                    <div className="flex items-center gap-2 text-muted-foreground">
                                        <ArrowRightLeft className="h-4 w-4 text-green-500" />
                                        <span className="text-xs font-medium">TO ACCOUNT</span>
                                    </div>
                                    <p className="font-semibold text-sm md:text-base">{transaction.to_account_display}</p>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <Badge variant="secondary" className="text-xs">
                                            {getAccountTypeLabel(transaction.to_account_type)}
                                        </Badge>
                                        <span>ID: {transaction.to_account_id}</span>
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            {/* Metadata */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-muted rounded-full">
                                        <Calendar className="h-4 w-4 text-muted-foreground" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Transaction Date</p>
                                        <p className="text-sm font-medium">{formatDate(transaction.date)}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-muted rounded-full">
                                        <User className="h-4 w-4 text-muted-foreground" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Initiated By</p>
                                        <p className="text-sm font-medium">{transaction.user}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-muted rounded-full">
                                        <Building2 className="h-4 w-4 text-muted-foreground" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Branch</p>
                                        <p className="text-sm font-medium">{transaction.branch_name}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-muted rounded-full">
                                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Transaction Type</p>
                                        <p className="text-sm font-medium capitalize">
                                            {transaction.type.replace("_", " ")}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Notes Section */}
                            {transaction.notes && (
                                <>
                                    <Separator />
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                            <FileText className="h-4 w-4 text-muted-foreground" />
                                            <p className="text-sm font-medium">Notes / Reference</p>
                                        </div>
                                        <div className="p-3 bg-muted/20 rounded-lg">
                                            <p className="text-sm text-muted-foreground">{transaction.notes}</p>
                                        </div>
                                    </div>
                                </>
                            )}

                            {/* Action Buttons */}
                            <div className="flex flex-wrap justify-end gap-2 pt-4 print:hidden">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => router.push(`/Accounts/centralaccounts/${accountId}`)}
                                >
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Back to Ledger
                                </Button>
                                {isTransferOut && (
                                    <Button
                                        size="sm"
                                        onClick={() => router.push(`/Accounts/centralaccounts/${accountId}/new-transfer`)}
                                    >
                                        <SendHorizontal className="mr-2 h-4 w-4" />
                                        New Transfer
                                    </Button>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Related Information Card */}
                    <Card className="mt-6 print:shadow-none print:border print:mt-4">
                        <CardHeader>
                            <CardTitle className="text-base flex items-center gap-2">
                                <Landmark className="h-4 w-4 text-primary" />
                                Related Account Information
                            </CardTitle>
                            <CardDescription>
                                Details about the accounts involved in this transaction
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <p className="text-xs font-medium text-muted-foreground">Source Account</p>
                                    <div className="p-3 border rounded-lg">
                                        <p className="font-medium">{transaction.from_account_display}</p>
                                        <p className="text-sm text-muted-foreground">Type: {getAccountTypeLabel(transaction.from_account_type)}</p>
                                        <Button
                                            variant="link"
                                            size="sm"
                                            className="p-0 h-auto text-xs mt-1"
                                            onClick={() => router.push(`/Accounts/centralaccounts/${transaction.from_account_id}`)}
                                        >
                                            View Account Ledger →
                                        </Button>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <p className="text-xs font-medium text-muted-foreground">Destination Account</p>
                                    <div className="p-3 border rounded-lg">
                                        <p className="font-medium">{transaction.to_account_display}</p>
                                        <p className="text-sm text-muted-foreground">Type: {getAccountTypeLabel(transaction.to_account_type)}</p>
                                        <Button
                                            variant="link"
                                            size="sm"
                                            className="p-0 h-auto text-xs mt-1"
                                            onClick={() => {
                                                if (transaction.to_account_type === "centralcash") {
                                                    router.push(`/Accounts/centralaccounts/${transaction.to_account_id}`);
                                                } else if (transaction.to_account_type === "pettycashaccount") {
                                                    router.push(`/Accounts/features/accounts/petty-cash/${transaction.to_account_id}`);
                                                } else {
                                                    router.push(`/Accounts/${transaction.to_account_type}/${transaction.to_account_id}`);
                                                }
                                            }}
                                        >
                                            View Account Details →
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}