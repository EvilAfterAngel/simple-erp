// app/(protected)/Accounts/features/accounts/pages/BankAccountPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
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
import { Landmark, MoreHorizontal, Edit, Trash2, Plus, Check, X, Search, Loader2, Banknote } from "lucide-react";

// Types - ONLY import from types
import { Bank, BankAccount } from "../types/account-types";

// Actions
import {
    getBanks,
    getBankAccounts,
    createBankAccount,
    updateBankAccount,
    deleteBankAccount,
    createBankAdjustment,
} from "../actions/account-actions";
import { getAllBranches } from "@/app/(protected)/Settings/branch/actions/Branchactions";
import { Branch } from "@/app/(protected)/Settings/branch/types/branchtypes";
import { formatCurrency } from "@/lib/utils/utils";

const ITEMS_PER_PAGE = 10;

export default function BankAccountPage() {
    const { can } = useAuth();
    const [accounts, setAccounts] = useState<BankAccount[]>([]);
    const [banks, setBanks] = useState<Bank[]>([]);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editValues, setEditValues] = useState({ account_name: "", account_number: "" });
    const [formData, setFormData] = useState({
        bank: "",
        account_name: "",
        account_number: "",
        is_default_clearing_account: false,
    });
    const [isAdjustmentDialogOpen, setIsAdjustmentDialogOpen] = useState(false);
    const [adjustmentAccount, setAdjustmentAccount] = useState<BankAccount | null>(null);
    const [adjustmentFormData, setAdjustmentFormData] = useState({
        branch: "",
        adjustment_type: "charge",
        amount: "",
        notes: "",
    });
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");

    const canEdit = can("change_bankaccount");
    const canDelete = can("delete_bankaccount");
    const canAdd = can("add_bankaccount");

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const fetchDependencies = useCallback(async () => {
        try {
            const [banksData, branchesData] = await Promise.all([
                getBanks({ page_size: "1000" }),
                getAllBranches(),
            ]);
            // Transform banks data to match the Bank type from types
            const transformedBanks: Bank[] = (banksData.results || []).map((bank: any) => ({
                id: bank.id,
                name: bank.name,
                is_active: bank.is_active ?? true, // Provide default if undefined
            }));
            setBanks(transformedBanks);
            setBranches(branchesData || []);
        } catch (error: any) {
            toast.error("Failed to load dependencies");
            console.error("Failed to fetch dependencies:", error);
        }
    }, []);

    const fetchBankAccounts = useCallback(async (search: string, page: number) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: String(page),
                page_size: String(ITEMS_PER_PAGE),
                ...(search && { search }),
            });
            const data = await getBankAccounts(params);
            // Transform bank accounts data to match the BankAccount type from types
            const transformedAccounts: BankAccount[] = (data.results || []).map((account: any) => ({
                id: account.id,
                bank: account.bank,
                bank_details: {
                    id: account.bank_details?.id,
                    name: account.bank_details?.name,
                    is_active: account.bank_details?.is_active ?? true,
                },
                account_name: account.account_name,
                account_number: account.account_number,
                balance: account.balance,
                is_default_clearing_account: account.is_default_clearing_account,
                is_active: account.is_active ?? true,
            }));
            setAccounts(transformedAccounts);
            setTotalCount(data.count);
        } catch (error: any) {
            toast.error("Failed to fetch bank accounts");
            console.error("Failed to fetch bank accounts:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDependencies();
    }, [fetchDependencies]);

    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearchTerm]);

    useEffect(() => {
        fetchBankAccounts(debouncedSearchTerm, currentPage);
    }, [debouncedSearchTerm, currentPage, fetchBankAccounts]);

    const refetchCurrentPage = () => {
        fetchBankAccounts(debouncedSearchTerm, currentPage);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.bank || !formData.account_name.trim() || !formData.account_number.trim()) {
            toast.error("Please fill all required fields");
            return;
        }
        setIsSubmitting(true);
        try {
            await createBankAccount({
                bank: parseInt(formData.bank),
                account_name: formData.account_name.trim(),
                account_number: formData.account_number.trim(),
                is_default_clearing_account: formData.is_default_clearing_account,
            });
            toast.success("Bank account added successfully!");
            setShowForm(false);
            setFormData({
                bank: "",
                account_name: "",
                account_number: "",
                is_default_clearing_account: false,
            });
            refetchCurrentPage();
        } catch (error: any) {
            toast.error(error.message || "Failed to add bank account.");
            console.error("Create bank account error:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdate = async (id: number) => {
        if (!editValues.account_name.trim() || !editValues.account_number.trim()) {
            toast.error("Account name and number cannot be empty.");
            return;
        }
        setIsSubmitting(true);
        try {
            await updateBankAccount(id, {
                account_name: editValues.account_name.trim(),
                account_number: editValues.account_number.trim(),
            });
            setEditingId(null);
            toast.success("Updated successfully!");
            refetchCurrentPage();
        } catch (error: any) {
            toast.error(error.message || "Failed to update account.");
            console.error("Update bank account error:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!canDelete) {
            toast.error("You don't have permission to delete bank accounts.");
            return;
        }
        setIsSubmitting(true);
        try {
            await deleteBankAccount(id);
            toast.success("Bank account moved to trash");
            if (accounts.length === 1 && currentPage > 1) {
                setCurrentPage((prev) => prev - 1);
            } else {
                refetchCurrentPage();
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to delete bank account.");
            console.error("Delete bank account error:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAdjustmentSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (
            !adjustmentFormData.branch ||
            !adjustmentFormData.amount ||
            !adjustmentFormData.notes ||
            !adjustmentAccount
        ) {
            toast.error("Please fill all required fields and select an account.");
            return;
        }
        if (parseFloat(adjustmentFormData.amount) <= 0) {
            toast.error("Amount must be greater than 0.");
            return;
        }

        setIsSubmitting(true);
        try {
            await createBankAdjustment({
                account_type: "bank",
                account_id: adjustmentAccount.id,
                branch: parseInt(adjustmentFormData.branch),
                adjustment_type: adjustmentFormData.adjustment_type as "charge" | "credit",
                amount: parseFloat(adjustmentFormData.amount),
                notes: adjustmentFormData.notes.trim(),
            });
            toast.success("Adjustment recorded successfully!");
            setIsAdjustmentDialogOpen(false);
            setAdjustmentFormData({
                branch: "",
                adjustment_type: "charge",
                amount: "",
                notes: "",
            });
            setAdjustmentAccount(null);
            refetchCurrentPage();
        } catch (error: any) {
            toast.error(error.message || "Failed to record adjustment.");
            console.error("Bank adjustment error:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    const generatePageNumbers = () => {
        const pages = [];
        const maxVisiblePages = 5;

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            pages.push(1);

            let startPage = Math.max(2, currentPage - Math.floor(maxVisiblePages / 2) + 1);
            let endPage = Math.min(totalPages - 1, currentPage + Math.floor(maxVisiblePages / 2) - 1);

            if (currentPage <= Math.ceil(maxVisiblePages / 2)) {
                endPage = maxVisiblePages - 1;
            } else if (currentPage > totalPages - Math.ceil(maxVisiblePages / 2)) {
                startPage = totalPages - maxVisiblePages + 2;
            }

            if (startPage > 2) {
                pages.push("...");
            }

            for (let i = startPage; i <= endPage; i++) {
                pages.push(i);
            }

            if (endPage < totalPages - 1) {
                pages.push("...");
            }

            if (!pages.includes(totalPages)) {
                pages.push(totalPages);
            }
        }
        return pages;
    };

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Bank Accounts</h2>
                    <p className="text-muted-foreground text-sm">Manage your organization's banking accounts</p>
                </div>
                {canAdd && (
                    <Button onClick={() => setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
                        {showForm ? <X className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
                        {showForm ? "Close Form" : "Add New Account"}
                    </Button>
                )}
            </div>

            {/* Search Bar */}
            <div className="relative w-full md:w-72 mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search by account name or number..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Accounts List ({totalCount})</CardTitle>
                </CardHeader>

                {/* Create Form */}
                {showForm && (
                    <form onSubmit={handleSubmit}>
                        <CardContent className="border-t pt-4 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Bank *</Label>
                                    <select
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-ring focus:outline-none"
                                        value={formData.bank}
                                        onChange={(e) => setFormData({ ...formData, bank: e.target.value })}
                                        required
                                        disabled={isSubmitting}
                                    >
                                        <option value="">Select Bank</option>
                                        {banks.map((bank) => (
                                            <option key={bank.id} value={bank.id}>
                                                {bank.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Account Name *</Label>
                                    <Input
                                        value={formData.account_name}
                                        onChange={(e) => setFormData({ ...formData, account_name: e.target.value })}
                                        placeholder="e.g. Main Operations"
                                        required
                                        disabled={isSubmitting}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Account Number *</Label>
                                    <Input
                                        value={formData.account_number}
                                        onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
                                        placeholder="e.g. 100-222-333"
                                        required
                                        disabled={isSubmitting}
                                    />
                                </div>
                                <div className="flex items-center space-x-2 pt-8">
                                    <Checkbox
                                        id="is_clearing"
                                        checked={formData.is_default_clearing_account}
                                        onCheckedChange={(checked) =>
                                            setFormData({ ...formData, is_default_clearing_account: checked as boolean })
                                        }
                                        disabled={isSubmitting}
                                    />
                                    <Label htmlFor="is_clearing" className="text-sm font-normal cursor-pointer">
                                        Default Clearing Account
                                    </Label>
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2 py-4 border-t">
                            <Button type="button" variant="ghost" onClick={() => setShowForm(false)} disabled={isSubmitting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save Bank Account"}
                            </Button>
                        </CardFooter>
                    </form>
                )}

                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-12">SL#</TableHead>
                                <TableHead>Bank</TableHead>
                                <TableHead>Account Name</TableHead>
                                <TableHead>Account Number</TableHead>
                                <TableHead className="text-right">Balance (TK)</TableHead>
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
                                        No bank accounts found matching your criteria.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                accounts.map((account, index) => (
                                    <TableRow
                                        key={account.id}
                                        className={account.is_default_clearing_account ? "bg-primary/5" : ""}
                                    >
                                        <TableCell className="text-muted-foreground">
                                            {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Landmark className="h-4 w-4 text-primary" />
                                                <span className="font-medium">{account.bank_details?.name || "N/A"}</span>
                                                {account.is_default_clearing_account && (
                                                    <Badge variant="default" className="text-[10px] px-1.5 py-0.5">
                                                        Default
                                                    </Badge>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {editingId === account.id ? (
                                                <Input
                                                    className="h-8"
                                                    value={editValues.account_name}
                                                    onChange={(e) =>
                                                        setEditValues({ ...editValues, account_name: e.target.value })
                                                    }
                                                    disabled={isSubmitting}
                                                />
                                            ) : (
                                                account.account_name
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {editingId === account.id ? (
                                                <Input
                                                    className="h-8"
                                                    value={editValues.account_number}
                                                    onChange={(e) =>
                                                        setEditValues({ ...editValues, account_number: e.target.value })
                                                    }
                                                    disabled={isSubmitting}
                                                />
                                            ) : (
                                                account.account_number
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right font-mono font-semibold">
                                            {formatCurrency(account.balance)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {editingId === account.id ? (
                                                <div className="flex justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleUpdate(account.id)}
                                                        disabled={isSubmitting}
                                                    >
                                                        <Check className="h-4 w-4 text-green-600" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setEditingId(null)}
                                                        disabled={isSubmitting}
                                                    >
                                                        <X className="h-4 w-4 text-red-600" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0" disabled={isSubmitting}>
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-48">
                                                        {canEdit && (
                                                            <>
                                                                <DropdownMenuItem
                                                                    onClick={() => {
                                                                        setEditingId(account.id);
                                                                        setEditValues({
                                                                            account_name: account.account_name,
                                                                            account_number: account.account_number,
                                                                        });
                                                                    }}
                                                                >
                                                                    <Edit className="mr-2 h-4 w-4 text-muted-foreground" /> Edit Info
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem
                                                                    onClick={() => {
                                                                        setAdjustmentAccount(account);
                                                                        setIsAdjustmentDialogOpen(true);
                                                                    }}
                                                                >
                                                                    <Banknote className="mr-2 h-4 w-4 text-muted-foreground" /> Manual Adjustment
                                                                </DropdownMenuItem>
                                                            </>
                                                        )}
                                                        {canDelete && (
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <DropdownMenuItem
                                                                        className="text-red-600"
                                                                        onSelect={(e) => e.preventDefault()}
                                                                    >
                                                                        <Trash2 className="mr-2 h-4 w-4" /> Move to Trash
                                                                    </DropdownMenuItem>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent>
                                                                    <AlertDialogHeader>
                                                                        <AlertDialogTitle>Delete Account?</AlertDialogTitle>
                                                                        <AlertDialogDescription>
                                                                            Are you sure you want to delete{" "}
                                                                            <strong>{account.account_name}</strong>?
                                                                            This action cannot be undone.
                                                                        </AlertDialogDescription>
                                                                    </AlertDialogHeader>
                                                                    <AlertDialogFooter>
                                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                        <AlertDialogAction
                                                                            onClick={() => handleDelete(account.id)}
                                                                            className="bg-red-600 hover:bg-red-700"
                                                                        >
                                                                            Confirm Delete
                                                                        </AlertDialogAction>
                                                                    </AlertDialogFooter>
                                                                </AlertDialogContent>
                                                            </AlertDialog>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>

                {totalPages > 1 && (
                    <CardFooter className="flex items-center justify-between border-t py-4">
                        <div className="text-xs text-muted-foreground">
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
                                            if (currentPage > 1) setCurrentPage((prev) => prev - 1);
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
                                            if (currentPage < totalPages) setCurrentPage((prev) => prev + 1);
                                        }}
                                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </CardFooter>
                )}
            </Card>

            {/* Bank Adjustment Dialog */}
            <Dialog open={isAdjustmentDialogOpen} onOpenChange={setIsAdjustmentDialogOpen}>
                <DialogContent>
                    <form onSubmit={handleAdjustmentSubmit}>
                        <DialogHeader>
                            <DialogTitle>Bank Balance Adjustment</DialogTitle>
                            <DialogDescription>
                                Record an adjustment for <strong>{adjustmentAccount?.account_name}</strong>. This will
                                create a bank charge or credit transaction.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label>Accounting Branch</Label>
                                <select
                                    required
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={adjustmentFormData.branch}
                                    onChange={(e) =>
                                        setAdjustmentFormData({ ...adjustmentFormData, branch: e.target.value })
                                    }
                                    disabled={isSubmitting}
                                >
                                    <option value="">Select Branch</option>
                                    {branches.map((branch) => (
                                        <option key={branch.id} value={branch.id}>
                                            {branch.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Adjustment Type</Label>
                                    <select
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                        value={adjustmentFormData.adjustment_type}
                                        onChange={(e) =>
                                            setAdjustmentFormData({ ...adjustmentFormData, adjustment_type: e.target.value })
                                        }
                                        disabled={isSubmitting}
                                    >
                                        <option value="charge">Charge (Subtract Fee)</option>
                                        <option value="credit">Credit (Add Interest/Refund)</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Amount (TK)</Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        required
                                        value={adjustmentFormData.amount}
                                        onChange={(e) =>
                                            setAdjustmentFormData({ ...adjustmentFormData, amount: e.target.value })
                                        }
                                        disabled={isSubmitting}
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Adjustment Reason / Notes</Label>
                                <Input
                                    required
                                    placeholder="e.g. Monthly maintenance fee"
                                    value={adjustmentFormData.notes}
                                    onChange={(e) =>
                                        setAdjustmentFormData({ ...adjustmentFormData, notes: e.target.value })
                                    }
                                    disabled={isSubmitting}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsAdjustmentDialogOpen(false)}
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : "Confirm Adjustment"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}