// app\(protected)\Sale\branchexpense\[id]\CashInHand.tsx
'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import {
  getPettyCashAccountWithExpenses,
  deletePettyCashExpense,
  restorePettyCashExpense,
  updatePettyCashExpense // Add this import
} from '@/app/(protected)/Sale/branchexpense/actions/branchexpense';
import { PettyCashAccountWithExpenses, PettyCashExpense } from '@/app/(protected)/Sale/branchexpense/types/branchexpenseTypes';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft,
  PlusCircle,
  RefreshCw,
  MoreHorizontal,
  Eye,
  Trash2,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Pencil // Add Pencil icon
} from 'lucide-react';
import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils/utils";
import PettyCashExpenseFormDialog from '../PettyCashExpenseForm';
import PettyCashExpenseEditDialog from './PettyCashExpenseEditDialog';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from '@/context/AuthContext';

export default function CashInHandPage() {
  const { id } = useParams<{ id: string }>();
  const [pettyCashAccount, setPettyCashAccount] = useState<PettyCashAccountWithExpenses | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEditFormOpen, setIsEditFormOpen] = useState(false); // Add state for edit form
  const [expenseToEdit, setExpenseToEdit] = useState<PettyCashExpense | null>(null); // Add state for expense being edited
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<PettyCashExpense | null>(null);
  const [showInactive, setShowInactive] = useState(false);

  const { can } = useAuth();

  // Permissions
  const canCreate = can('add');
  const canEdit = can('change');
  const canDelete = can('delete');
  const canView = can('view');

  const fetchAccountAndExpenses = useCallback(async (showRefresh = false) => {
    if (showRefresh) setIsRefreshing(true); else setIsLoading(true);
    setError(null);

    try {
      if (!id) {
        setError("Petty Cash Account ID is missing.");
        return;
      }

      const accountId = parseInt(id, 10);
      if (isNaN(accountId)) {
        setError("Invalid Petty Cash Account ID.");
        return;
      }

      const data = await getPettyCashAccountWithExpenses(accountId);
      setPettyCashAccount(data);

    } catch (e: any) {
      console.error("Error fetching petty cash account and expenses:", e);
      setError(e.message || "Failed to load petty cash account and expenses.");
      toast.error("Failed to load account details", {
        description: e.message || "Please try again"
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAccountAndExpenses();
  }, [fetchAccountAndExpenses]);

  const handleRefresh = () => {
    fetchAccountAndExpenses(true);
  };

  const handleExpenseCreated = () => {
    setIsFormOpen(false);
    fetchAccountAndExpenses();
    toast.success("Expense added successfully");
  };

  const handleExpenseUpdated = () => {
    setIsEditFormOpen(false);
    setExpenseToEdit(null);
    fetchAccountAndExpenses();
    toast.success("Expense updated successfully");
  };

  const handleEditClick = (expense: PettyCashExpense) => {
    setExpenseToEdit(expense);
    setIsEditFormOpen(true);
  };

  const handleSoftDelete = async (expense: PettyCashExpense) => {
    setActionLoading(expense.id);
    try {
      await deletePettyCashExpense(expense.id);
      toast.success("Expense deleted successfully");
      fetchAccountAndExpenses();
    } catch (error: any) {
      toast.error("Failed to delete expense", {
        description: error?.message || "Please try again"
      });
    } finally {
      setActionLoading(null);
      setExpenseToDelete(null);
    }
  };

  const handleRestore = async (expenseId: number) => {
    setActionLoading(expenseId);
    try {
      await restorePettyCashExpense(expenseId);
      toast.success("Expense restored successfully");
      fetchAccountAndExpenses();
    } catch (error: any) {
      toast.error("Failed to restore expense", {
        description: error?.message || "Please try again"
      });
    } finally {
      setActionLoading(null);
    }
  };

  const filteredExpenses = pettyCashAccount?.expenses?.filter(expense =>
    showInactive ? true : expense.is_active !== false
  ) || [];

  const filteredTransfers = pettyCashAccount?.fund_transfers?.filter(transfer =>
    showInactive ? true : transfer.is_active !== false
  ) || [];

  if (isLoading) {
    return (
      <div className="w-full max-w-7xl mx-auto p-4">
        <div className="flex items-center gap-4 mb-8">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-64" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-[400px] w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full max-w-7xl mx-auto p-4">
        <div className="space-y-4">
          <Button asChild variant="outline" size="sm">
            <Link href="/Sale/branchexpense">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to All Accounts
            </Link>
          </Button>
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-destructive">
                <AlertCircle className="h-12 w-12 mx-auto mb-4" />
                <p className="font-semibold text-lg">Error</p>
                <p>{error}</p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => fetchAccountAndExpenses()}
                >
                  <RefreshCw className="mr-2 h-4 w-4" /> Try Again
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!id || !pettyCashAccount) {
    return (
      <div className="w-full max-w-7xl mx-auto p-4">
        <div className="space-y-4">
          <Button asChild variant="outline" size="sm">
            <Link href="/Sale/branchexpense">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to All Accounts
            </Link>
          </Button>
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-muted-foreground">
                <AlertCircle className="h-12 w-12 mx-auto mb-4" />
                <p className="text-lg">No petty cash account found.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="w-full max-w-7xl mx-auto p-4 bg-background text-foreground">
        {/* Header */}
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/Sale/branchexpense">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Link>
              </Button>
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
            <h1 className="text-2xl font-bold flex items-center gap-2">
              Petty Cash Ledger - {pettyCashAccount.branch_name}
              <Badge variant={pettyCashAccount.is_active ? "default" : "outline"}>
                {pettyCashAccount.is_active ? "Active" : "Inactive"}
              </Badge>
            </h1>
            <p className="text-lg text-green-600 font-semibold">
              Current Balance: {formatCurrency(Number(pettyCashAccount.balance))}
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setShowInactive(!showInactive)}
            >
              {showInactive ? "Hide" : "Show"} Inactive
            </Button>
            {canCreate && pettyCashAccount.is_active && (
              <Button onClick={() => setIsFormOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add Expense
              </Button>
            )}
          </div>
        </header>

        {/* Funding History */}
        <Card className="w-full overflow-hidden mb-8">
          <CardHeader className="bg-muted/50">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Funding History (Money In)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>From Account</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead>Added By</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTransfers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                        No funds have been transferred to this account yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredTransfers.map((transfer) => (
                      <TableRow key={transfer.id}>
                        <TableCell>{formatDate(transfer.date)}</TableCell>
                        <TableCell>{transfer.from_account}</TableCell>
                        <TableCell>{transfer.notes || "N/A"}</TableCell>
                        <TableCell>{transfer.user}</TableCell>
                        <TableCell className="text-right font-medium text-green-600">
                          {formatCurrency(Number(transfer.amount))}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="md:hidden space-y-4 p-4">
              {filteredTransfers.length === 0 ? (
                <div className="text-center text-muted-foreground py-4">
                  No funds transferred yet.
                </div>
              ) : (
                filteredTransfers.map((transfer) => (
                  <Card key={transfer.id} className="p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-medium text-lg">Fund Transfer</h3>
                        <p className="text-sm text-muted-foreground">
                          From: {transfer.from_account}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Date: {formatDate(transfer.date)}
                        </p>
                        {transfer.notes && (
                          <p className="text-sm mt-1">Notes: {transfer.notes}</p>
                        )}
                      </div>
                      <div className="text-right font-bold text-green-600">
                        {formatCurrency(Number(transfer.amount))}
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Expense History */}
        <Card className="w-full overflow-hidden">
          <CardHeader className="bg-muted/50">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-600" />
              Expense History (Money Out)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px]">ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Created By</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    {(canEdit || canDelete) && (
                      <TableHead className="text-right w-[80px]">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredExpenses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                        No expenses recorded yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredExpenses.map((expense) => {
                      const isLoading = actionLoading === expense.id;
                      return (
                        <TableRow
                          key={expense.id}
                          className={!expense.is_active ? 'bg-muted/30' : ''}
                        >
                          <TableCell className="font-medium">{expense.id}</TableCell>
                          <TableCell>{expense.name}</TableCell>
                          <TableCell>{expense.notes || "N/A"}</TableCell>
                          <TableCell>{formatDate(expense.date)}</TableCell>
                          <TableCell>{expense.created_by_email}</TableCell>
                          <TableCell className="text-center">
                            <Badge variant={expense.is_active ? "default" : "outline"}>
                              {expense.is_active ? "Active" : "Deleted"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-medium text-red-600">
                            - {formatCurrency(Number(expense.amount))}
                          </TableCell>
                          {(canEdit || canDelete) && (
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0" disabled={isLoading}>
                                    <span className="sr-only">Open menu</span>
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {canView && (
                                    <DropdownMenuItem
                                      onClick={() => {
                                        toast.info("View details - to be implemented");
                                      }}
                                    >
                                      <Eye className="mr-2 h-4 w-4" />
                                      <span>View Details</span>
                                    </DropdownMenuItem>
                                  )}

                                  {/* Add Edit option for active expenses */}
                                  {expense.is_active && canEdit && (
                                    <DropdownMenuItem onClick={() => handleEditClick(expense)}>
                                      <Pencil className="mr-2 h-4 w-4" />
                                      <span>Edit</span>
                                    </DropdownMenuItem>
                                  )}

                                  {!expense.is_active && canEdit && (
                                    <DropdownMenuItem onClick={() => handleRestore(expense.id)}>
                                      <RotateCcw className="mr-2 h-4 w-4" />
                                      <span>Restore</span>
                                    </DropdownMenuItem>
                                  )}

                                  {expense.is_active && canDelete && (
                                    <DropdownMenuItem
                                      className="text-red-600 focus:text-red-600"
                                      onSelect={(e) => {
                                        e.preventDefault();
                                        setExpenseToDelete(expense);
                                      }}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      <span>Delete</span>
                                    </DropdownMenuItem>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="md:hidden space-y-4 p-4">
              {filteredExpenses.length === 0 ? (
                <div className="text-center text-muted-foreground py-4">
                  No expenses recorded yet.
                </div>
              ) : (
                filteredExpenses.map((expense) => (
                  <Card
                    key={expense.id}
                    className={`p-4 ${!expense.is_active ? 'bg-muted/30' : ''}`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium text-lg">{expense.name}</h3>
                          <Badge variant={expense.is_active ? "default" : "outline"} className="text-xs">
                            {expense.is_active ? "Active" : "Deleted"}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Date: {formatDate(expense.date)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          By: {expense.created_by_email}
                        </p>
                        {expense.notes && (
                          <p className="text-sm mt-1">Notes: {expense.notes}</p>
                        )}
                      </div>
                      <div className="text-right font-bold text-red-600">
                        - {formatCurrency(Number(expense.amount))}
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Expense Dialog */}
      {pettyCashAccount && (
        <PettyCashExpenseFormDialog
          isOpen={isFormOpen}
          onOpenChange={setIsFormOpen}
          pettyCashAccountId={parseInt(id, 10)}
          branchName={pettyCashAccount.branch_name}
          onSuccess={handleExpenseCreated}
        />
      )}

      {/* Edit Expense Dialog */}
      {pettyCashAccount && expenseToEdit && (
        <PettyCashExpenseEditDialog
          isOpen={isEditFormOpen}
          onOpenChange={setIsEditFormOpen}
          expense={expenseToEdit}
          branchName={pettyCashAccount.branch_name}
          onSuccess={handleExpenseUpdated}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={!!expenseToDelete}
        onOpenChange={(open) => !open && setExpenseToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Expense</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{expenseToDelete?.name}"?
              This action can be undone by restoring the expense later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => expenseToDelete && handleSoftDelete(expenseToDelete)}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}