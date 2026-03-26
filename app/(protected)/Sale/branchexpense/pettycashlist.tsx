// app\(protected)\Sale\branchexpense\pettycashlist.tsx
'use client';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PettyCash } from "./types/branchexpenseTypes";
import { getPettyCashAccounts, deletePettyCashAccount, restorePettyCashAccount } from "./actions/branchexpense";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@/lib/utils/utils";
import { useDebounce } from "use-debounce";
import { Search, RefreshCw, Eye, MoreHorizontal, RotateCcw, Power, PowerOff, PlusCircle } from "lucide-react";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import PettyCashExpenseFormDialog from "./PettyCashExpenseForm"; 

const ITEMS_PER_PAGE = 10;

export default function PettyCashList() {
    const [pettyCashAccounts, setPettyCashAccounts] = useState<PettyCash[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [actionLoading, setActionLoading] = useState<number | null>(null);
    const [accountToToggle, setAccountToToggle] = useState<PettyCash | null>(null);
    const [toggleAction, setToggleAction] = useState<'activate' | 'deactivate' | 'restore' | null>(null);

    // State for expense form
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedAccountForExpense, setSelectedAccountForExpense] = useState<PettyCash | null>(null);

    const router = useRouter();
    const { can } = useAuth();

    // Permissions
    const canView = can('view');
    const canEdit = can('change');
    const canDelete = can('delete');
    const canCreate = can('add');

    // State for pagination and search
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm] = useDebounce(searchTerm, 500);

    const fetchPettyAccounts = useCallback(async (page: number, search: string, showRefresh = false) => {
        if (showRefresh) setIsRefreshing(true); else setIsLoading(true);
        setError(null);

        try {
            const queryParams = {
                page,
                page_size: ITEMS_PER_PAGE,
                search: search || undefined,
            };

            const paginatedData = await getPettyCashAccounts(queryParams);
            setPettyCashAccounts(paginatedData.results || []);
            setTotalCount(paginatedData.count);
            setTotalPages(Math.ceil(paginatedData.count / ITEMS_PER_PAGE));
        } catch (e: unknown) {
            const errorMessage = e instanceof Error ? e.message : "Failed to load petty cash funds.";
            setError(errorMessage);
            toast.error("Failed to load petty cash accounts", {
                description: errorMessage
            });
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchPettyAccounts(currentPage, debouncedSearchTerm);
    }, [currentPage, debouncedSearchTerm, fetchPettyAccounts]);

    // Reset to page 1 when search changes
    useEffect(() => {
        if (currentPage !== 1) {
            setCurrentPage(1);
        }
    }, [debouncedSearchTerm]);

    const handleRefresh = () => {
        fetchPettyAccounts(currentPage, debouncedSearchTerm, true);
    };

    const handleToggleStatus = async () => {
        if (!accountToToggle) return;

        setActionLoading(accountToToggle.id);
        try {
            if (toggleAction === 'restore' || toggleAction === 'activate') {
                // Both restore and activate use the restore endpoint
                await restorePettyCashAccount(accountToToggle.id);
                toast.success("Account restored successfully");
            } else if (toggleAction === 'deactivate') {
                // Deactivate uses soft delete
                await deletePettyCashAccount(accountToToggle.id);
                toast.success("Account deactivated successfully");
            }
            fetchPettyAccounts(currentPage, debouncedSearchTerm);
        } catch (error: any) {
            toast.error(`Failed to ${toggleAction} account`, {
                description: error?.message || "Please try again"
            });
        } finally {
            setActionLoading(null);
            setAccountToToggle(null);
            setToggleAction(null);
        }
    };

    const handleAddExpense = (account: PettyCash) => {
        setSelectedAccountForExpense(account);
        setIsFormOpen(true);
    };

    const handleExpenseCreated = () => {
        setIsFormOpen(false);
        setSelectedAccountForExpense(null);
        fetchPettyAccounts(currentPage, debouncedSearchTerm);
        toast.success("Expense added successfully");
    };

    // Pagination helpers
    const generatePageNumbers = () => {
        const pages: (number | string)[] = [];
        const maxVisiblePages = 5;

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) pages.push(i);
        } else {
            pages.push(1);
            let start = Math.max(2, currentPage - 1);
            let end = Math.min(totalPages - 1, currentPage + 1);

            if (currentPage <= 2) end = Math.min(totalPages - 1, 4);
            if (currentPage >= totalPages - 1) start = Math.max(2, totalPages - 3);

            if (start > 2) pages.push('...');
            for (let i = start; i <= end; i++) pages.push(i);
            if (end < totalPages - 1) pages.push('...');
            if (totalPages > 1) pages.push(totalPages);
        }
        return pages;
    };

    const handlePreviousPage = () => {
        if (currentPage > 1) setCurrentPage(p => p - 1);
    };

    const handleNextPage = () => {
        if (currentPage < totalPages) setCurrentPage(p => p + 1);
    };

    const handlePageClick = (page: number) => setCurrentPage(page);

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

    // Get confirmation message based on action
    const getConfirmationMessage = () => {
        if (!accountToToggle) return '';

        switch (toggleAction) {
            case 'activate':
                return `Are you sure you want to activate the petty cash account for ${accountToToggle.branch_name}? This will allow new expenses to be added.`;
            case 'deactivate':
                return `Are you sure you want to deactivate the petty cash account for ${accountToToggle.branch_name}? This will prevent new expenses from being added.`;
            case 'restore':
                return `Are you sure you want to restore the petty cash account for ${accountToToggle.branch_name}? This will make it visible and usable again.`;
            default:
                return '';
        }
    };

    return (
        <>
            <Card className="border rounded-lg overflow-hidden max-w-4xl mx-auto">
                <CardHeader className="bg-muted/50">
                    <div className="flex justify-between items-center">
                        <CardTitle className="text-lg font-semibold">
                            Petty Cash Accounts ({totalCount})
                        </CardTitle>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleRefresh}
                            disabled={isRefreshing}
                        >
                            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                            Refresh
                        </Button>
                    </div>
                    <div className="relative pt-2">
                        <Search className="absolute left-2.5 top-4 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search by branch name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-8"
                        />
                    </div>
                </CardHeader>

                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[50px]">SL#</TableHead>
                                    <TableHead className="min-w-[150px]">Branch Name</TableHead>
                                    <TableHead className="text-right w-[120px]">Balance</TableHead>
                                    <TableHead className="text-center w-[100px]">Status</TableHead>
                                    {(canView || canEdit || canDelete || canCreate) && (
                                        <TableHead className="text-right w-[120px]">Actions</TableHead>
                                    )}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    Array.from({ length: 5 }).map((_, index) => (
                                        <TableRow key={index}>
                                            <TableCell><Skeleton className="h-4 w-6" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                            <TableCell className="text-right"><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                                            <TableCell className="text-center"><Skeleton className="h-6 w-16 mx-auto" /></TableCell>
                                            {(canView || canEdit || canDelete || canCreate) && (
                                                <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                                            )}
                                        </TableRow>
                                    ))
                                ) : error ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="py-8 text-center text-red-500">
                                            {error}
                                        </TableCell>
                                    </TableRow>
                                ) : pettyCashAccounts.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                                            {searchTerm ? "No accounts match your search." : "No petty cash accounts found."}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    pettyCashAccounts.map((fund, index) => {
                                        const isLoading = actionLoading === fund.id;
                                        return (
                                            <TableRow
                                                key={fund.id}
                                                className={`hover:bg-muted/50 ${!fund.is_active ? 'bg-muted/30' : ''}`}
                                            >
                                                <TableCell className="font-medium">
                                                    {startIndex + index + 1}
                                                </TableCell>
                                                <TableCell className="py-2">
                                                    {canView ? (
                                                        <button
                                                            onClick={() => router.push(`/Sale/branchexpense/${fund.id}`)}
                                                            className="text-blue-600 hover:underline font-medium text-left"
                                                        >
                                                            {fund.branch_name}
                                                        </button>
                                                    ) : (
                                                        <span>{fund.branch_name}</span>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right py-2 font-medium">
                                                    {formatCurrency(Number(fund.balance))}
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <Badge variant={fund.is_active ? "default" : "outline"}>
                                                        {fund.is_active ? "Active" : "Inactive"}
                                                    </Badge>
                                                </TableCell>
                                                {(canView || canEdit || canDelete || canCreate) && (
                                                    <TableCell className="text-right">
                                                        <div className="flex justify-end gap-2">
                                                            {canCreate && fund.is_active && (
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => handleAddExpense(fund)}
                                                                    className="text-green-600 hover:text-green-700"
                                                                    disabled={isLoading}
                                                                >
                                                                    <PlusCircle className="h-4 w-4 mr-1" />
                                                                    Add Expense
                                                                </Button>
                                                            )}
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button variant="ghost" className="h-8 w-8 p-0" disabled={isLoading}>
                                                                        <span className="sr-only">Open menu</span>
                                                                        <MoreHorizontal className="h-4 w-4" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end">
                                                                    {canView && (
                                                                        <DropdownMenuItem onClick={() => router.push(`/Sale/branchexpense/${fund.id}`)}>
                                                                            <Eye className="mr-2 h-4 w-4" />
                                                                            <span>View Details</span>
                                                                        </DropdownMenuItem>
                                                                    )}

                                                                    {!fund.is_active && canEdit && (
                                                                        <DropdownMenuItem
                                                                            onClick={() => {
                                                                                setAccountToToggle(fund);
                                                                                setToggleAction('restore');
                                                                            }}
                                                                        >
                                                                            <RotateCcw className="mr-2 h-4 w-4" />
                                                                            <span>Restore</span>
                                                                        </DropdownMenuItem>
                                                                    )}

                                                                    {fund.is_active && canEdit && (
                                                                        <DropdownMenuItem
                                                                            onClick={() => {
                                                                                setAccountToToggle(fund);
                                                                                setToggleAction('deactivate');
                                                                            }}
                                                                            className="text-amber-600 focus:text-amber-600"
                                                                        >
                                                                            <PowerOff className="mr-2 h-4 w-4" />
                                                                            <span>Deactivate</span>
                                                                        </DropdownMenuItem>
                                                                    )}
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        </div>
                                                    </TableCell>
                                                )}
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>

                {totalPages > 1 && (
                    <CardFooter className="flex items-center justify-between border-t py-4">
                        <div className="text-xs text-muted-foreground">
                            Showing{" "}
                            <strong>
                                {totalCount > 0 ? startIndex + 1 : 0}-
                                {Math.min(startIndex + ITEMS_PER_PAGE, totalCount)}
                            </strong>{" "}
                            of <strong>{totalCount}</strong> accounts
                        </div>
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious
                                        href="#"
                                        onClick={(e) => { e.preventDefault(); handlePreviousPage(); }}
                                        className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>

                                {generatePageNumbers().map((page, index) => (
                                    <PaginationItem key={index}>
                                        {page === '...' ? (
                                            <span className="px-4 py-2">...</span>
                                        ) : (
                                            <PaginationLink
                                                href="#"
                                                isActive={currentPage === page}
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    handlePageClick(page as number);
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
                                        onClick={(e) => { e.preventDefault(); handleNextPage(); }}
                                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                                    />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </CardFooter>
                )}
            </Card>

            {/* Confirmation Dialog for Status Changes */}
            <AlertDialog
                open={!!accountToToggle && !!toggleAction}
                onOpenChange={(open) => !open && setAccountToToggle(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {toggleAction === 'activate' && 'Activate Petty Cash Account'}
                            {toggleAction === 'deactivate' && 'Deactivate Petty Cash Account'}
                            {toggleAction === 'restore' && 'Restore Petty Cash Account'}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {getConfirmationMessage()}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleToggleStatus}
                            className={
                                toggleAction === 'deactivate'
                                    ? 'bg-amber-600 hover:bg-amber-700'
                                    : toggleAction === 'activate'
                                        ? 'bg-green-600 hover:bg-green-700'
                                        : ''
                            }
                        >
                            {toggleAction === 'activate' && 'Activate'}
                            {toggleAction === 'deactivate' && 'Deactivate'}
                            {toggleAction === 'restore' && 'Restore'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Add Expense Form Dialog */}
            {selectedAccountForExpense && (
                <PettyCashExpenseFormDialog
                    isOpen={isFormOpen}
                    onOpenChange={(open) => {
                        console.log("Dialog onOpenChange:", open); // Add this
                        setIsFormOpen(open);
                        if (!open) setSelectedAccountForExpense(null);
                    }}
                    pettyCashAccountId={selectedAccountForExpense.id}
                    branchName={selectedAccountForExpense.branch_name}
                    onSuccess={handleExpenseCreated}
                />
            )}
        </>
    );
}