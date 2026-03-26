// app/(protected)/Accounts/features/accounts/pages/MFSAccountPage.tsx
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
import { Smartphone, MoreHorizontal, Edit, Trash2, Plus, Check, X, Search, Loader2 } from "lucide-react";
import { MFSAccount } from "../types/account-types";
import { createMFSAccount, deleteMFSAccount, getMFSAccounts, updateMFSAccount } from "../actions/account-actions";
import { formatCurrency } from "@/lib/utils/utils";


const ITEMS_PER_PAGE = 10;

export default function MFSAccountPage() {
    const { can } = useAuth();
    const [accounts, setAccounts] = useState<MFSAccount[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editValues, setEditValues] = useState({ provider_name: "", account_number: "" });
    const [formData, setFormData] = useState({ provider_name: "", account_number: "" });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");

    const canEdit = can("change_mfsaccount");
    const canDelete = can("delete_mfsaccount");
    const canAdd = can("add_mfsaccount");

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const fetchAccounts = useCallback(async (page: number, search: string) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: String(page),
                page_size: String(ITEMS_PER_PAGE),
                ...(search && { search }),
            });
            const data = await getMFSAccounts(params);
            setAccounts(data.results);
            setTotalCount(data.count);
            setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
        } catch (error) {
            toast.error("Failed to fetch mobile payment accounts");
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearchTerm]);

    useEffect(() => {
        fetchAccounts(currentPage, debouncedSearchTerm);
    }, [currentPage, debouncedSearchTerm, fetchAccounts]);

    const refetchCurrentPage = () => {
        fetchAccounts(currentPage, debouncedSearchTerm);
    };

    const handleAddClick = () => {
        setShowForm(true);
        setFormData({ provider_name: "", account_number: "" });
    };

    const startEditing = (account: MFSAccount) => {
        setEditingId(account.id);
        setEditValues({
            provider_name: account.provider_name,
            account_number: account.account_number,
        });
        setShowForm(false);
    };

    const cancelEditing = () => {
        setEditingId(null);
    };

    const handleCancelAdd = () => {
        setShowForm(false);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setEditValues(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.provider_name.trim() || !formData.account_number.trim()) {
            toast.error("Please fill in all required fields");
            return;
        }
        setIsSubmitting(true);
        try {
            await createMFSAccount({
                provider_name: formData.provider_name.trim(),
                account_number: formData.account_number.trim(),
            });
            setShowForm(false);
            toast.success("Mobile payment account added successfully!");
            refetchCurrentPage();
        } catch (error: any) {
            toast.error(error.message || "Failed to add account");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdate = async (id: number) => {
        if (!editValues.provider_name?.trim() || !editValues.account_number?.trim()) {
            toast.error("Provider Name and Account Number are required.");
            return;
        }
        setIsSubmitting(true);
        try {
            await updateMFSAccount(id, {
                provider_name: editValues.provider_name.trim(),
                account_number: editValues.account_number.trim(),
            });
            setEditingId(null);
            toast.success("Mobile payment account updated successfully!");
            refetchCurrentPage();
        } catch (error: any) {
            toast.error(error.message || "Failed to update account");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        setIsSubmitting(true);
        try {
            await deleteMFSAccount(id);
            toast.success("Mobile payment account deleted successfully!");
            if (accounts.length === 1 && currentPage > 1) {
                setCurrentPage(prev => prev - 1);
            } else {
                refetchCurrentPage();
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to delete account");
        } finally {
            setIsSubmitting(false);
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

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Mobile Payment Accounts</h2>
                    <p className="text-muted-foreground text-sm">Manage MFS accounts like bKash, Nagad, Rocket</p>
                </div>
                {canAdd && (
                    <Button onClick={handleAddClick} disabled={showForm}>
                        <Plus className="mr-2 h-4 w-4" /> Add New
                    </Button>
                )}
            </div>

            {/* Search Bar */}
            <div className="relative w-full md:w-72 mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search by provider or account number..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Accounts ({totalCount})</CardTitle>
                </CardHeader>

                {/* Create Form */}
                {showForm && (
                    <form onSubmit={handleSubmit}>
                        <CardContent className="border-t pt-4 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="provider_name">Provider Name *</Label>
                                    <Input
                                        id="provider_name"
                                        name="provider_name"
                                        value={formData.provider_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., bKash, Nagad, Rocket"
                                        disabled={isSubmitting}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="account_number">Account Number *</Label>
                                    <Input
                                        id="account_number"
                                        name="account_number"
                                        value={formData.account_number}
                                        onChange={handleInputChange}
                                        placeholder="e.g., 017XXXXXXXX"
                                        disabled={isSubmitting}
                                        required
                                    />
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2 py-4 border-t">
                            <Button type="button" variant="outline" onClick={handleCancelAdd} disabled={isSubmitting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save Account"}
                            </Button>
                        </CardFooter>
                    </form>
                )}

                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-12">SL#</TableHead>
                                <TableHead>Provider</TableHead>
                                <TableHead>Account Number</TableHead>
                                <TableHead className="text-right">Balance (TK)</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-12">
                                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                                        <p className="text-sm text-muted-foreground mt-2">Loading accounts...</p>
                                    </TableCell>
                                </TableRow>
                            ) : accounts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                                        No mobile payment accounts found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                accounts.map((account, index) => (
                                    <TableRow key={account.id}>
                                        <TableCell className="text-muted-foreground">
                                            {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {editingId === account.id ? (
                                                <Input
                                                    name="provider_name"
                                                    value={editValues.provider_name}
                                                    onChange={handleEditInputChange}
                                                    className="max-w-xs"
                                                    disabled={isSubmitting}
                                                    required
                                                />
                                            ) : (
                                                <div className="flex items-center gap-2">
                                                    <Smartphone className="h-4 w-4 text-primary" />
                                                    {account.provider_name}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {editingId === account.id ? (
                                                <Input
                                                    name="account_number"
                                                    value={editValues.account_number}
                                                    onChange={handleEditInputChange}
                                                    className="max-w-xs"
                                                    disabled={isSubmitting}
                                                    required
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
                                                    <Button variant="ghost" size="sm" onClick={() => handleUpdate(account.id)} disabled={isSubmitting}>
                                                        <Check className="h-4 w-4 text-green-600" />
                                                    </Button>
                                                    <Button variant="ghost" size="sm" onClick={cancelEditing} disabled={isSubmitting}>
                                                        <X className="h-4 w-4 text-red-600" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        {canEdit && (
                                                            <DropdownMenuItem onClick={() => startEditing(account)}>
                                                                <Edit className="mr-2 h-4 w-4" /> Edit
                                                            </DropdownMenuItem>
                                                        )}
                                                        {canDelete && (
                                                            <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                    <DropdownMenuItem className="text-red-600" onSelect={(e) => e.preventDefault()}>
                                                                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                                                                    </DropdownMenuItem>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent>
                                                                    <AlertDialogHeader>
                                                                        <AlertDialogTitle>Delete {account.provider_name} account?</AlertDialogTitle>
                                                                        <AlertDialogDescription>
                                                                            This action cannot be undone and will permanently delete the account.
                                                                        </AlertDialogDescription>
                                                                    </AlertDialogHeader>
                                                                    <AlertDialogFooter>
                                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                        <AlertDialogAction onClick={() => handleDelete(account.id)} className="bg-red-600 hover:bg-red-700">
                                                                            Delete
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
                                            if (currentPage > 1) setCurrentPage(prev => prev - 1);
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
                                            if (currentPage < totalPages) setCurrentPage(prev => prev + 1);
                                        }}
                                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </CardFooter>
                )}
            </Card>
        </div>
    );
}