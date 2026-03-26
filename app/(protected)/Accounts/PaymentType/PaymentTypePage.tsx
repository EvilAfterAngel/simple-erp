// app/(protected)/Accounts/features/accounts/pages/PaymentTypePage.tsx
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
import { CreditCard, MoreHorizontal, Edit, Trash2, Plus, Check, X, Loader2 } from "lucide-react";
import { PaymentTypeModel } from "../types/account-types";
import { createPaymentType, deletePaymentType, getPaymentTypes, updatePaymentType } from "../actions/account-actions";

const ITEMS_PER_PAGE = 10;

export default function PaymentTypePage() {
    const { can } = useAuth();
    const [paymentTypes, setPaymentTypes] = useState<PaymentTypeModel[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editValue, setEditValue] = useState("");
    const [formData, setFormData] = useState({ name: "" });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);

    const canEdit = can("change_paymenttype");
    const canDelete = can("delete_paymenttype");
    const canAdd = can("add_paymenttype");

    const fetchPaymentTypes = useCallback(async (page: number) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: String(page),
                page_size: String(ITEMS_PER_PAGE),
            });
            const response = await getPaymentTypes(params);
            setPaymentTypes(response.results);
            setTotalCount(response.count);
            setTotalPages(Math.ceil(response.count / ITEMS_PER_PAGE));
        } catch (error: any) {
            toast.error(error.message || "Failed to fetch payment types");
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPaymentTypes(currentPage);
    }, [currentPage, fetchPaymentTypes]);

    const refetchCurrentPage = () => {
        fetchPaymentTypes(currentPage);
    };

    const handleAddClick = () => {
        setShowForm(true);
        setEditingId(null);
        setFormData({ name: "" });
    };

    const startEditing = (paymentType: PaymentTypeModel) => {
        setEditingId(paymentType.id);
        setEditValue(paymentType.name);
        setShowForm(false);
    };

    const cancelEditing = () => {
        setEditingId(null);
        setEditValue("");
    };

    const handleCancelAdd = () => {
        setShowForm(false);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name.trim()) {
            toast.error("Please enter a payment type name");
            return;
        }
        setIsSubmitting(true);
        try {
            await createPaymentType({ name: formData.name.trim() });
            setShowForm(false);
            toast.success("Payment type added successfully!");
            refetchCurrentPage();
        } catch (error: any) {
            toast.error(error.message || "Failed to add payment type");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdate = async (id: number) => {
        if (!editValue.trim()) {
            toast.error("Please enter a payment type name");
            return;
        }
        const originalPaymentType = paymentTypes.find(pt => pt.id === id);
        if (originalPaymentType && originalPaymentType.name === editValue.trim()) {
            setEditingId(null);
            return;
        }
        setIsSubmitting(true);
        try {
            await updatePaymentType(id, { name: editValue.trim() });
            setEditingId(null);
            toast.success("Payment type updated successfully!");
            refetchCurrentPage();
        } catch (error: any) {
            toast.error(error.message || "Failed to update payment type");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        setIsSubmitting(true);
        try {
            await deletePaymentType(id);
            toast.success("Payment type deleted successfully!");
            if (paymentTypes.length === 1 && currentPage > 1) {
                setCurrentPage(prev => prev - 1);
            } else {
                refetchCurrentPage();
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to delete payment type");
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

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Payment Types</h2>
                    <p className="text-muted-foreground text-sm">Manage payment methods for transactions</p>
                </div>
                {canAdd && (
                    <Button onClick={handleAddClick} disabled={showForm}>
                        <Plus className="mr-2 h-4 w-4" /> Add New
                    </Button>
                )}
            </div>

            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Payment Types ({totalCount})</CardTitle>
                </CardHeader>

                {/* Create Form */}
                {showForm && (
                    <form onSubmit={handleSubmit}>
                        <CardContent className="border-t pt-4 space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Payment Type Name *</Label>
                                <Input
                                    id="name"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    placeholder="e.g., Cash, Card, Bank Transfer"
                                    disabled={isSubmitting}
                                    required
                                />
                            </div>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2 py-4 border-t">
                            <Button type="button" variant="outline" onClick={handleCancelAdd} disabled={isSubmitting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save"}
                            </Button>
                        </CardFooter>
                    </form>
                )}

                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-12">SL#</TableHead>
                                <TableHead>Payment Type</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center py-12">
                                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                                        <p className="text-sm text-muted-foreground mt-2">Loading payment types...</p>
                                    </TableCell>
                                </TableRow>
                            ) : paymentTypes.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center py-12 text-muted-foreground">
                                        No payment types found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                paymentTypes.map((paymentType, index) => (
                                    <TableRow key={paymentType.id}>
                                        <TableCell className="text-muted-foreground">
                                            {startIndex + index + 1}
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {editingId === paymentType.id ? (
                                                <Input
                                                    value={editValue}
                                                    onChange={(e) => setEditValue(e.target.value)}
                                                    className="max-w-xs"
                                                    disabled={isSubmitting}
                                                />
                                            ) : (
                                                <div className="flex items-center gap-2">
                                                    <CreditCard className="h-4 w-4 text-primary" />
                                                    {paymentType.name}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {editingId === paymentType.id ? (
                                                <div className="flex justify-end gap-1">
                                                    <Button variant="ghost" size="sm" onClick={() => handleUpdate(paymentType.id)} disabled={isSubmitting}>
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
                                                            <DropdownMenuItem onClick={() => startEditing(paymentType)}>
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
                                                                        <AlertDialogTitle>Delete {paymentType.name}?</AlertDialogTitle>
                                                                        <AlertDialogDescription>
                                                                            This action cannot be undone.
                                                                        </AlertDialogDescription>
                                                                    </AlertDialogHeader>
                                                                    <AlertDialogFooter>
                                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                        <AlertDialogAction onClick={() => handleDelete(paymentType.id)} className="bg-red-600 hover:bg-red-700">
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
                            of <strong>{totalCount}</strong> payment types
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