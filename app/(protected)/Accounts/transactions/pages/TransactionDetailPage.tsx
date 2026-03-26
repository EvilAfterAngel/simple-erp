// app/(protected)/Accounts/features/transactions/pages/TransactionDetailPage.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Loader2, ArrowLeft, FileText, Banknote, CreditCard, User, Building2, Calendar, Receipt, AlertCircle } from "lucide-react";

// Types
import { Transaction } from "../../types/account-types";

// Actions
import { getTransaction } from "../../actions/account-actions";
import { formatCurrency, formatDateTime } from "@/lib/utils/utils";

interface TransactionDetailPageProps {
    id: string;
}

export default function TransactionDetailPage({ id }: TransactionDetailPageProps) {
    const router = useRouter();
    const { can } = useAuth();
    const [transaction, setTransaction] = useState<Transaction | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const canView = can("view_transaction");

    useEffect(() => {
        const fetchTransaction = async () => {
            if (!canView) {
                setError("You don't have permission to view this transaction");
                setIsLoading(false);
                return;
            }

            try {
                setIsLoading(true);
                const data = await getTransaction(id);
                setTransaction(data);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to load transaction");
            } finally {
                setIsLoading(false);
            }
        };
        fetchTransaction();
    }, [id, canView]);

    // Corrected transaction effect mapping
    const getTransactionEffect = (type: string): "debit" | "credit" => {
        const creditTypes = ["sale", "income", "bank_credit", "delivery_income"];
        const debitTypes = ["refund", "supplier_payment", "expense", "bank_charge"];

        if (creditTypes.includes(type)) return "credit";
        if (debitTypes.includes(type)) return "debit";
        return "debit"; // default to debit for unknown types
    };

    const getPaymentAccountDisplay = (tx: Transaction): string => {
        if (tx.bank_account) return `Bank: ${tx.bank_account.account_name}`;
        if (tx.mfs_account) return `MFS: ${tx.mfs_account.provider_name} - ${tx.mfs_account.account_number}`;
        if (tx.cash_account) return `Cash: ${tx.cash_account.branch_name}`;
        if (tx.petty_cash_account) return `Petty Cash: ${tx.petty_cash_account.branch_name}`;
        if (tx.project_account) return `Project Fund: ${tx.project_account.account_name || "Project Account"}`;
        return "N/A";
    };

    const getChequeStatusBadge = (status: string | null | undefined) => {
        if (!status) return null;

        const statusConfig = {
            pending: { variant: "outline", className: "bg-yellow-50 text-yellow-700 border-yellow-200" },
            cleared: { variant: "outline", className: "bg-green-50 text-green-700 border-green-200" },
            rejected: { variant: "outline", className: "bg-red-50 text-red-700 border-red-200" }
        };

        const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;

        return (
            <Badge variant="outline" className={config.className}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
            </Badge>
        );
    };

    const renderSourceObjectDisplay = (sourceObject: any) => {
        if (!sourceObject) return null;

        // If it's a string, display it
        if (typeof sourceObject === "string") {
            return <p className="text-sm">{sourceObject}</p>;
        }

        // If it's an object, try to display meaningful info
        if (typeof sourceObject === "object") {
            // Check for common patterns
            if (sourceObject.id && sourceObject.transaction_type) {
                return (
                    <div>
                        <p className="text-sm font-medium">Type: {sourceObject.transaction_type}</p>
                        <p className="text-sm">ID: {sourceObject.id}</p>
                        {sourceObject.amount && <p className="text-sm">Amount: {formatCurrency(sourceObject.amount)}</p>}
                    </div>
                );
            }

            // Fallback to safe string representation
            try {
                const safeString = JSON.stringify(sourceObject, null, 2);
                return <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">{safeString}</pre>;
            } catch (e) {
                return <p className="text-sm text-muted-foreground">[Complex object]</p>;
            }
        }

        return <p className="text-sm">{String(sourceObject)}</p>;
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (error || !transaction) {
        return (
            <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                <p className="text-destructive">{error || "Transaction not found"}</p>
                <Button variant="outline" className="mt-4" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                </Button>
            </div>
        );
    }

    const effect = getTransactionEffect(transaction.transaction_type);
    const isDebit = effect === "debit";
    const isSoftDeleted = transaction.is_active === false;

    return (
        <div className="w-full max-w-5xl mx-auto">
            <div className="mb-4">
                <Button variant="outline" size="sm" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Transactions
                </Button>
            </div>

            {isSoftDeleted && (
                <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800">
                    <div className="flex items-center gap-2">
                        <AlertCircle className="h-5 w-5" />
                        <span className="font-medium">Soft Deleted Transaction</span>
                        <span className="text-sm">
                            This transaction was deleted on {transaction.deleted_at ? formatDateTime(transaction.deleted_at) : "unknown date"}
                        </span>
                    </div>
                </div>
            )}

            <div className={`flex flex-col md:flex-row justify-between items-start md:items-center gap-4 p-6 rounded-2xl border mb-6 ${isSoftDeleted ? "bg-yellow-50/50 border-yellow-200" : "bg-primary/5 border-primary/10"
                }`}>
                <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-full ${isDebit ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600"}`}>
                        <Receipt className="h-6 w-6" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight capitalize">
                            {transaction.transaction_type.replace(/_/g, " ")}
                        </h1>
                        <p className="text-muted-foreground">Reference ID: {transaction.id}</p>
                    </div>
                </div>
                <div className="text-left md:text-right">
                    <p className={`text-4xl font-black ${isDebit ? "text-red-600" : "text-green-600"}`}>
                        {isDebit ? "-" : "+"} {formatCurrency(transaction.amount)}
                    </p>
                    <p className="text-sm font-medium opacity-70">on {formatDateTime(transaction.date)}</p>
                </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
                {/* Financial Information */}
                <Card className="md:col-span-2">
                    <CardHeader>
                        <CardTitle className="text-lg">Financial Information</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-y-4 text-sm">
                        <div>
                            <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Method</p>
                            <p className="font-medium text-base capitalize">{transaction.payment_type.name}</p>
                        </div>

                        <div>
                            <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Transaction Type</p>
                            <p className="font-medium text-base capitalize">{transaction.transaction_type.replace(/_/g, " ")}</p>
                        </div>

                        {transaction.bank_account && (
                            <div className="col-span-2">
                                <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Bank Account</p>
                                <p className="font-medium">{transaction.bank_account.account_name}</p>
                                <p className="text-xs text-muted-foreground">
                                    {transaction.bank_account.bank_details?.name} • {transaction.bank_account.account_number}
                                </p>
                            </div>
                        )}

                        {transaction.mfs_account && (
                            <div className="col-span-2">
                                <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">MFS Account</p>
                                <p className="font-medium">{transaction.mfs_account.provider_name}</p>
                                <p className="font-mono text-sm">{transaction.mfs_account.account_number}</p>
                            </div>
                        )}

                        {transaction.cash_account && (
                            <div className="col-span-2">
                                <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Cash Account</p>
                                <p className="font-medium">Main Cash Drawer - {transaction.cash_account.branch_name}</p>
                            </div>
                        )}

                        {transaction.petty_cash_account && (
                            <div className="col-span-2">
                                <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Petty Cash Account</p>
                                <p className="font-medium">Petty Cash - {transaction.petty_cash_account.branch_name}</p>
                            </div>
                        )}

                        {transaction.project_account && (
                            <div className="col-span-2">
                                <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Project Account</p>
                                <p className="font-medium">Project Fund: {transaction.project_account.account_name || "N/A"}</p>
                                {transaction.project && (
                                    <p className="text-xs text-muted-foreground">Project: {transaction.project.name}</p>
                                )}
                            </div>
                        )}

                        {transaction.cheque_number && (
                            <div className="col-span-2">
                                <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Cheque Details</p>
                                <p className="font-medium">#{transaction.cheque_number}</p>
                                <div className="mt-1">
                                    {getChequeStatusBadge(transaction.cheque_status)}
                                </div>
                            </div>
                        )}

                        <div>
                            <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Balance Updated</p>
                            <Badge variant={transaction.has_balance_updated ? "default" : "secondary"}>
                                {transaction.has_balance_updated ? "Yes" : "No"}
                            </Badge>
                        </div>
                    </CardContent>
                </Card>

                {/* Audit & Source Info */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Audit & Source</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Source Document</p>
                            {transaction.source_object_display ? (
                                <div className="p-3 bg-muted/50 rounded-lg border">
                                    {renderSourceObjectDisplay(transaction.source_object_display)}
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground italic">Manual entry (No source document)</p>
                            )}
                        </div>
                        <Separator />
                        <div>
                            <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Branch</p>
                            <p className="font-medium">{transaction.branch.name}</p>
                            {transaction.branch.phone_number && (
                                <p className="text-xs text-muted-foreground">{transaction.branch.phone_number}</p>
                            )}
                        </div>
                        <div>
                            <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Processed By</p>
                            <p className="font-medium">{transaction.user?.full_name || transaction.user?.email || "System"}</p>
                            {transaction.user?.emp_id && (
                                <p className="text-xs text-muted-foreground">ID: {transaction.user.emp_id}</p>
                            )}
                        </div>
                        {transaction.created_by && (
                            <div>
                                <p className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-widest">Created By</p>
                                <p className="text-sm">{transaction.created_by}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Notes & Additional Info */}
                <Card className="md:col-span-3">
                    <CardHeader>
                        <CardTitle className="text-lg">Notes & Additional Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {transaction.supplier && (
                            <div className="p-4 border rounded-lg bg-muted/20">
                                <p className="text-xs text-muted-foreground uppercase font-bold mb-1">Associated Supplier</p>
                                <p className="font-semibold">{transaction.supplier.supplier_name}</p>
                            </div>
                        )}

                        {transaction.project && !transaction.project_account && (
                            <div className="p-4 border rounded-lg bg-muted/20">
                                <p className="text-xs text-muted-foreground uppercase font-bold mb-1">Associated Project</p>
                                <p className="font-semibold">{transaction.project.name}</p>
                            </div>
                        )}

                        <div>
                            <p className="text-xs text-muted-foreground uppercase font-bold mb-2">Internal Notes</p>
                            <p className="text-sm leading-relaxed whitespace-pre-line">
                                {transaction.notes || "No additional notes provided for this transaction."}
                            </p>
                        </div>

                        {transaction.content_type_model && (
                            <div className="pt-2">
                                <p className="text-xs text-muted-foreground uppercase font-bold mb-1">Content Type</p>
                                <p className="text-xs font-mono text-muted-foreground">{transaction.content_type_model}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}