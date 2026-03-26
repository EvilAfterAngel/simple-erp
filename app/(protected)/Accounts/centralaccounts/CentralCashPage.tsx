// app\(protected)\Accounts\centralaccounts\CentralCashPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

// Icons
import { Landmark, MoreHorizontal, Edit, Trash2, Plus, Check, X, Loader2, Eye, RefreshCw, Coins, ArrowUpCircle } from "lucide-react";

// Types
import { CentralCash, CentralCashDeposit, CentralCashWithdrawal } from "../types/account-types";

// Actions
import { getCentralCashes, createCentralCash, updateCentralCash, deleteCentralCash, getCentralCashDeposits, getCentralCashWithdrawals } from "../actions/account-actions";

// Sub-components
import { DepositForm } from "./components/DepositForm";
import { WithdrawalForm } from "./components/WithdrawalForm";
import { formatCurrency, formatDateTime } from "@/lib/utils/utils";

const ITEMS_PER_PAGE = 10;

// Accounts List Component (internal)
function CentralCashAccountsList({
    accounts,
    loading,
    totalCount,
    currentPage,
    totalPages,
    editingId,
    editValues,
    isSubmitting,
    onEdit,
    onUpdate,
    onCancelEdit,
    onDelete,
    onRestore,
    onViewLedger,
    onPageChange,
    formatCurrency,
    canEdit,
    canDelete
}: any) {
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

    return (
        <div>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-12">SL#</TableHead>
                        <TableHead>Account Name</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead className="text-right">Balance</TableHead>
                        <TableHead className="text-right">Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {loading ? (
                        <TableRow>
                            <TableCell colSpan={6} className="text-center py-12">
                                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                                <p className="text-sm text-muted-foreground mt-2">Loading accounts...</p>
                            </TableCell>
                        </TableRow>
                    ) : accounts.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                                No central cash accounts found.
                            </TableCell>
                        </TableRow>
                    ) : (
                        accounts.map((account: CentralCash, index: number) => (
                            <TableRow key={account.id} className={!account.is_active ? "opacity-70 italic" : ""}>
                                <TableCell className="text-muted-foreground">
                                    {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                                </TableCell>
                                <TableCell className="font-medium">
                                    {editingId === account.id ? (
                                        <Input
                                            value={editValues.name}
                                            onChange={(e) => onEdit(e.target.value, editValues.location)}
                                            className="max-w-xs"
                                            disabled={isSubmitting}
                                        />
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <Landmark className="h-4 w-4 text-primary" />
                                            {account.name}
                                        </div>
                                    )}
                                </TableCell>
                                <TableCell>
                                    {editingId === account.id ? (
                                        <Input
                                            value={editValues.location}
                                            onChange={(e) => onEdit(editValues.name, e.target.value)}
                                            className="max-w-xs"
                                            disabled={isSubmitting}
                                        />
                                    ) : (
                                        account.location
                                    )}
                                </TableCell>
                                <TableCell className="text-right font-mono font-semibold">
                                    {formatCurrency(account.balance)}
                                </TableCell>
                                <TableCell>
                                    <Badge variant={account.is_active ? "default" : "destructive"}>
                                        {account.is_active ? "Active" : "Inactive"}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                    {editingId === account.id ? (
                                        <div className="flex justify-end gap-1">
                                            <Button variant="ghost" size="sm" onClick={() => onUpdate(account.id)} disabled={isSubmitting}>
                                                <Check className="h-4 w-4 text-green-600" />
                                            </Button>
                                            <Button variant="ghost" size="sm" onClick={onCancelEdit} disabled={isSubmitting}>
                                                <X className="h-4 w-4 text-red-600" />
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="flex justify-end gap-1">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onViewLedger(account.id)}
                                                title="View Ledger"
                                            >
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={isSubmitting}>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    {account.is_active && canEdit && (
                                                        <DropdownMenuItem
                                                            onClick={() => {
                                                                onEdit(account.name, account.location);
                                                            }}
                                                        >
                                                            <Edit className="mr-2 h-4 w-4" /> Edit
                                                        </DropdownMenuItem>
                                                    )}
                                                    {account.is_active && canDelete && (
                                                        <DropdownMenuItem className="text-red-600" onSelect={() => onDelete(account)}>
                                                            <Trash2 className="mr-2 h-4 w-4" /> Move to Trash
                                                        </DropdownMenuItem>
                                                    )}
                                                    {!account.is_active && canDelete && (
                                                        <DropdownMenuItem onSelect={() => onRestore(account)}>
                                                            <RefreshCw className="mr-2 h-4 w-4" /> Restore
                                                        </DropdownMenuItem>
                                                    )}
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>

            {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-muted-foreground">
                        Showing{" "}
                        <strong>
                            {totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-
                            {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)}
                        </strong>{" "}
                        of <strong>{totalCount}</strong> accounts
                    </div>
                    <Pagination>
                        <PaginationContent>
                            <PaginationItem>
                                <PaginationPrevious
                                    href="#"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        if (currentPage > 1) onPageChange(currentPage - 1);
                                    }}
                                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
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
                                                onPageChange(page as number);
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
                                        if (currentPage < totalPages) onPageChange(currentPage + 1);
                                    }}
                                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                                />
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>
                </div>
            )}
        </div>
    );
}

// Deposits List Component
function DepositsList() {
    const [deposits, setDeposits] = useState<CentralCashDeposit[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [isLoading, setIsLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const { can } = useAuth();

    const canCreate = can("add_centralcashdeposit");

    const fetchDeposits = async (page: number) => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                page: String(page),
                page_size: String(ITEMS_PER_PAGE),
            });
            const data = await getCentralCashDeposits(params);
            setDeposits(data.results);
            setTotalCount(data.count);
        } catch (error) {
            toast.error("Failed to fetch deposits");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchDeposits(currentPage);
    }, [currentPage]);

    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);


    if (isLoading) {
        return (
            <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div>
            <div className="flex justify-end mb-4">
                {canCreate && (
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button size="sm">
                                <Plus className="mr-2 h-4 w-4" />
                                New Deposit
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px]">
                            <DialogHeader>
                                <DialogTitle>Create New Deposit</DialogTitle>
                            </DialogHeader>
                            <DepositForm onSuccess={() => {
                                setIsDialogOpen(false);
                                fetchDeposits(currentPage);
                            }} />
                        </DialogContent>
                    </Dialog>
                )}
            </div>

            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-12">SL#</TableHead>
                        <TableHead>Account</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>User</TableHead>
                        <TableHead>Notes</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {deposits.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                                No deposits found.
                            </TableCell>
                        </TableRow>
                    ) : (
                        deposits.map((deposit, index) => (
                            <TableRow key={deposit.id}>
                                <TableCell>{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}</TableCell>
                                <TableCell className="font-medium">{deposit.central_cash_name}</TableCell>
                                <TableCell>{formatDateTime(deposit.date)}</TableCell>
                                <TableCell>{deposit.user_email}</TableCell>
                                <TableCell>{deposit.notes || "N/A"}</TableCell>
                                <TableCell className="text-right font-semibold">{formatCurrency(deposit.amount)}</TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>

            {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-muted-foreground">
                        Page {currentPage} of {totalPages} ({totalCount} deposits)
                    </div>
                    <Pagination>
                        <PaginationContent>
                            <PaginationItem>
                                <PaginationPrevious
                                    href="#"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        if (currentPage > 1) setCurrentPage(p => p - 1);
                                    }}
                                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                                />
                            </PaginationItem>
                            <PaginationItem>
                                <PaginationNext
                                    href="#"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        if (currentPage < totalPages) setCurrentPage(p => p + 1);
                                    }}
                                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                                />
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>
                </div>
            )}
        </div>
    );
}

// Withdrawals List Component
function WithdrawalsList() {
    const [withdrawals, setWithdrawals] = useState<CentralCashWithdrawal[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [isLoading, setIsLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const { can } = useAuth();

    const canCreate = can("add_centralcashwithdrawal");

    const fetchWithdrawals = async (page: number) => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                page: String(page),
                page_size: String(ITEMS_PER_PAGE),
            });
            const data = await getCentralCashWithdrawals(params);
            setWithdrawals(data.results);
            setTotalCount(data.count);
        } catch (error) {
            toast.error("Failed to fetch withdrawals");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchWithdrawals(currentPage);
    }, [currentPage]);

    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    const formatCurrency = (amount: string) => {
        return new Intl.NumberFormat("en-BD", {
            style: "currency",
            currency: "BDT",
            minimumFractionDigits: 2,
        }).format(parseFloat(amount));
    };

    const formatDateTime = (dateString: string) => {
        return new Date(dateString).toLocaleString("en-BD", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    if (isLoading) {
        return (
            <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div>
            <div className="flex justify-end mb-4">
                {canCreate && (
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button size="sm">
                                <Plus className="mr-2 h-4 w-4" />
                                New Withdrawal
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px]">
                            <DialogHeader>
                                <DialogTitle>Create New Withdrawal</DialogTitle>
                            </DialogHeader>
                            <WithdrawalForm onSuccess={() => {
                                setIsDialogOpen(false);
                                fetchWithdrawals(currentPage);
                            }} />
                        </DialogContent>
                    </Dialog>
                )}
            </div>

            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-12">SL#</TableHead>
                        <TableHead>Account</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>User</TableHead>
                        <TableHead>Notes</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {withdrawals.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                                No withdrawals found.
                            </TableCell>
                        </TableRow>
                    ) : (
                        withdrawals.map((withdrawal, index) => (
                            <TableRow key={withdrawal.id}>
                                <TableCell>{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}</TableCell>
                                <TableCell className="font-medium">{withdrawal.central_cash_name}</TableCell>
                                <TableCell>{formatDateTime(withdrawal.date)}</TableCell>
                                <TableCell>{withdrawal.user_email}</TableCell>
                                <TableCell>{withdrawal.notes || "N/A"}</TableCell>
                                <TableCell className="text-right font-semibold">{formatCurrency(withdrawal.amount)}</TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>

            {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-muted-foreground">
                        Page {currentPage} of {totalPages} ({totalCount} withdrawals)
                    </div>
                    <Pagination>
                        <PaginationContent>
                            <PaginationItem>
                                <PaginationPrevious
                                    href="#"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        if (currentPage > 1) setCurrentPage(p => p - 1);
                                    }}
                                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                                />
                            </PaginationItem>
                            <PaginationItem>
                                <PaginationNext
                                    href="#"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        if (currentPage < totalPages) setCurrentPage(p => p + 1);
                                    }}
                                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                                />
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>
                </div>
            )}
        </div>
    );
}

// Main Component
export default function CentralCashPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [accounts, setAccounts] = useState<CentralCash[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editValues, setEditValues] = useState({ name: "", location: "" });
    const [formData, setFormData] = useState({ name: "", location: "" });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [activeTab, setActiveTab] = useState("accounts");

    // State for soft delete/restore
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [accountToDelete, setAccountToDelete] = useState<CentralCash | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
    const [accountToRestore, setAccountToRestore] = useState<CentralCash | null>(null);
    const [isRestoring, setIsRestoring] = useState(false);

    const canEdit = can("change_centralcash");
    const canDelete = can("delete_centralcash");
    const canAdd = can("add_centralcash");

    const fetchAccounts = useCallback(async (page: number) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: String(page),
                page_size: String(ITEMS_PER_PAGE),
            });
            const data = await getCentralCashes(params);
            setAccounts(data.results);
            setTotalCount(data.count);
            setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
        } catch (error) {
            toast.error("Failed to fetch central cash accounts");
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAccounts(currentPage);
    }, [currentPage, fetchAccounts]);

    const refetchCurrentPage = () => {
        fetchAccounts(currentPage);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name.trim() || !formData.location.trim()) {
            toast.error("Please fill all required fields");
            return;
        }
        setIsSubmitting(true);
        try {
            await createCentralCash(formData);
            toast.success("Central cash account added successfully!");
            setShowForm(false);
            setFormData({ name: "", location: "" });
            refetchCurrentPage();
        } catch (error: any) {
            toast.error(error.message || "Failed to add account");
            console.error("Create central cash account error:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdate = async (id: number) => {
        if (!editValues.name.trim() || !editValues.location.trim()) {
            toast.error("Please fill all required fields");
            return;
        }
        setIsSubmitting(true);
        try {
            await updateCentralCash(id, editValues);
            setEditingId(null);
            toast.success("Account updated successfully!");
            refetchCurrentPage();
        } catch (error: any) {
            toast.error(error.message || "Failed to update account");
            console.error("Update central cash account error:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteClick = (account: CentralCash) => {
        if (!canDelete) {
            toast.error("You don't have permission to move accounts to trash.");
            return;
        }
        setAccountToDelete(account);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!accountToDelete) return;
        setIsDeleting(true);
        try {
            await updateCentralCash(accountToDelete.id, { is_active: false });
            toast.success("Account moved to trash.");
            setDeleteDialogOpen(false);
            if (accounts.length === 1 && currentPage > 1) {
                setCurrentPage(prev => prev - 1);
            } else {
                refetchCurrentPage();
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to move account to trash.");
            console.error("Soft delete central cash account error:", error);
        } finally {
            setIsDeleting(false);
            setAccountToDelete(null);
        }
    };

    const handleRestoreClick = (account: CentralCash) => {
        if (!canDelete) {
            toast.error("You don't have permission to restore accounts.");
            return;
        }
        setAccountToRestore(account);
        setRestoreDialogOpen(true);
    };

    const handleRestoreConfirm = async () => {
        if (!accountToRestore) return;
        setIsRestoring(true);
        try {
            await updateCentralCash(accountToRestore.id, { is_active: true });
            toast.success("Account restored successfully!");
            setRestoreDialogOpen(false);
            refetchCurrentPage();
        } catch (error: any) {
            toast.error(error.message || "Failed to restore account.");
            console.error("Restore central cash account error:", error);
        } finally {
            setIsRestoring(false);
            setAccountToRestore(null);
        }
    };

    const handleViewLedger = (accountId: number) => {
        router.push(`/Accounts/centralaccounts/${accountId}`);
    };

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Central Cash Management</h2>
                    <p className="text-muted-foreground text-sm">Manage central cash accounts, deposits, and withdrawals</p>
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-3 mb-6">
                    <TabsTrigger value="accounts" className="flex items-center gap-2">
                        <Landmark className="h-4 w-4" />
                        Accounts
                    </TabsTrigger>
                    <TabsTrigger value="deposits" className="flex items-center gap-2">
                        <Coins className="h-4 w-4" />
                        Deposits
                    </TabsTrigger>
                    <TabsTrigger value="withdrawals" className="flex items-center gap-2">
                        <ArrowUpCircle className="h-4 w-4" />
                        Withdrawals
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="accounts">
                    <Card>
                        <CardHeader className="pb-3">
                            <div className="flex justify-between items-center">
                                <CardTitle className="text-lg">Accounts ({totalCount})</CardTitle>
                                {canAdd && (
                                    <Button onClick={() => setShowForm(true)} disabled={showForm} size="sm">
                                        <Plus className="mr-2 h-4 w-4" /> Add New Account
                                    </Button>
                                )}
                            </div>
                        </CardHeader>

                        {showForm && (
                            <form onSubmit={handleSubmit}>
                                <CardContent className="border-t pt-4 space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="name">Account Name *</Label>
                                            <Input
                                                id="name"
                                                name="name"
                                                value={formData.name}
                                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                placeholder="e.g., Head Office Safe"
                                                disabled={isSubmitting}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="location">Location *</Label>
                                            <Input
                                                id="location"
                                                name="location"
                                                value={formData.location}
                                                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                                placeholder="e.g., Main Building, 2nd Floor"
                                                disabled={isSubmitting}
                                                required
                                            />
                                        </div>
                                    </div>
                                </CardContent>
                                <CardFooter className="flex justify-end gap-2 py-4 border-t">
                                    <Button type="button" variant="outline" onClick={() => setShowForm(false)} disabled={isSubmitting}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={isSubmitting}>
                                        {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save Account"}
                                    </Button>
                                </CardFooter>
                            </form>
                        )}

                        <CardContent className="p-0">
                            <CentralCashAccountsList
                                accounts={accounts}
                                loading={loading}
                                totalCount={totalCount}
                                currentPage={currentPage}
                                totalPages={totalPages}
                                editingId={editingId}
                                editValues={editValues}
                                isSubmitting={isSubmitting}
                                onEdit={(name: string, location: string) => setEditValues({ name, location })}
                                onUpdate={handleUpdate}
                                onCancelEdit={() => setEditingId(null)}
                                onDelete={handleDeleteClick}
                                onRestore={handleRestoreClick}
                                onViewLedger={handleViewLedger}
                                onPageChange={setCurrentPage}
                                formatCurrency={formatCurrency}
                                canEdit={canEdit}
                                canDelete={canDelete}
                            />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="deposits">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Coins className="h-5 w-5 text-primary" />
                                Central Cash Deposits
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <DepositsList />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="withdrawals">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <ArrowUpCircle className="h-5 w-5 text-primary" />
                                Central Cash Withdrawals
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <WithdrawalsList />
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Move {accountToDelete?.name} to Trash?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will mark the account as inactive and remove it from active lists. You can restore it later.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteConfirm} className="bg-red-600 hover:bg-red-700" disabled={isDeleting}>
                            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Confirm Move to Trash
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Restore Confirmation Dialog */}
            <AlertDialog open={restoreDialogOpen} onOpenChange={setRestoreDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Restore {accountToRestore?.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will make the account active again and available for transactions.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isRestoring}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleRestoreConfirm} disabled={isRestoring}>
                            {isRestoring && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Confirm Restore
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}