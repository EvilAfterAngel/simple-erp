// app/pos/branchexpense/[id]/page.tsx (Updated)

'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react'; // Import useCallback
import { getPettyCashAccountWithExpensesById } from '@/app/pos/branchexpense/actions/branchexpense';
import { PettyCashAccountWithExpenses } from '@/app/pos/branchexpense/types/branchexpenseTypes';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PlusCircle } from 'lucide-react'; // Import PlusCircle
import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils/utils";
import PettyCashExpenseFormDialog from './PettyCashExpenseFormDialog';


export default function PettyCashExpenseListPage() {
  const { id } = useParams<{ id: string }>();
  const [pettyCashAccount, setPettyCashAccount] = useState<PettyCashAccountWithExpenses | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false); // State to manage the form dialog

  const fetchAccountAndExpenses = useCallback(async () => {
    setIsLoading(true);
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

      const data = await getPettyCashAccountWithExpensesById(accountId);
      setPettyCashAccount(data);

    } catch (e: any) {
      console.error("Error fetching petty cash account and expenses:", e);
      setError(e.message || "Failed to load petty cash account and expenses.");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAccountAndExpenses();
  }, [fetchAccountAndExpenses]);

  // Handle successful creation by re-fetching data
  const handleExpenseCreated = () => {
    setIsFormOpen(false);
    fetchAccountAndExpenses();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };
  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (isLoading || !id) {
    // ... (Skeleton/Loading state remains the same)
    return (
      <div className="w-full max-w-7xl mx-auto p-4 bg-background text-foreground">
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div className="space-y-2">
            <Button asChild variant="outline" size="sm" className="mb-2">
              <Link href="/pos/branchexpense">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to All Accounts
              </Link>
            </Button>
            <Skeleton className="h-8 w-64" />
          </div>
        </header>
        <Card className="w-full overflow-hidden">
          <CardHeader className="bg-muted/50">
            <Skeleton className="h-6 w-1/2" />
          </CardHeader>
          <CardContent className="grid gap-4 p-4">
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (error || !pettyCashAccount) {
    // ... (Error state remains the same)
    return (
        <div className="w-full max-w-7xl mx-auto p-4 bg-background text-foreground">
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div className="space-y-2">
            <Button asChild variant="outline" size="sm" className="mb-2">
              <Link href="/pos/branchexpense">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to All Accounts
              </Link>
            </Button>
            <h1 className="text-2xl font-bold">Petty Cash Expenses</h1>
          </div>
        </header>
        <Card className="w-full overflow-hidden">
          <CardHeader className="bg-muted/50">
            <CardTitle className="text-lg font-semibold">Error</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="py-8 text-center text-red-500">{error || "Petty cash account not found."}</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <div className="w-full max-w-7xl mx-auto p-4 bg-background text-foreground">
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div className="space-y-2">
            <Button asChild variant="outline" size="sm" className="mb-2">
              <Link href="/pos/branchexpense">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to All Accounts
              </Link>
            </Button>
            <h1 className="text-2xl font-bold">
              Petty Cash Expenses - {pettyCashAccount.branch_name}
            </h1>
            <p className="text-lg text-green-600 font-semibold">
                Current Balance: {formatCurrency(Number(pettyCashAccount.balance))}
            </p>
          </div>
          {/* Add Expense Button */}
          <Button onClick={() => setIsFormOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" /> Add Expense
          </Button>
        </header>

        <Card className="w-full overflow-hidden">
            <CardHeader className="bg-muted/50">
                <CardTitle className="text-lg font-semibold">Expense History</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
                 {/* Desktop Table (full columns) */}
                <div className="hidden md:block">
                    <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead className="w-[100px]">ID</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Notes</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Created By</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {pettyCashAccount.expenses.length === 0 ? (
                             <TableRow>
                                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                                    No expenses recorded yet.
                                </TableCell>
                            </TableRow>
                        ) : (
                            pettyCashAccount.expenses.map((expense) => (
                            <TableRow key={expense.id}>
                                <TableCell className="font-medium">{expense.id}</TableCell>
                                <TableCell>{expense.name}</TableCell>
                                <TableCell>{expense.notes || "N/A"}</TableCell>
                                <TableCell>{formatDate(expense.date)}</TableCell>
                                <TableCell>{expense.created_by_email}</TableCell>
                                <TableCell className="text-right font-medium text-red-600">
                                    {formatCurrency(Number(expense.amount))}
                                </TableCell>
                            </TableRow>
                        )))}
                    </TableBody>
                    </Table>
                </div>

                {/* Mobile Cards (simplified) */}
                <div className="md:hidden space-y-4 p-4">
                    {pettyCashAccount.expenses.length === 0 ? (
                        <div className="text-center text-muted-foreground py-4">No expenses recorded yet.</div>
                    ) : (
                        pettyCashAccount.expenses.map((expense) => (
                            <Card key={expense.id} className="p-4">
                                <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="font-medium text-lg">{expense.name}</h3>
                                    <p className="text-sm text-muted-foreground">Date: {formatDate(expense.date)}</p>
                                    <p className="text-sm text-muted-foreground">By: {expense.created_by_email}</p>
                                    {expense.notes && <p className="text-sm mt-1">Notes: {expense.notes}</p>}
                                </div>
                                <div className="text-right font-bold text-red-600">
                                    {formatCurrency(Number(expense.amount))}
                                </div>
                                </div>
                            </Card>
                        ))
                    )}
                </div>
            </CardContent>
        </Card>
      </div>
      
      {/* Expense Form Dialog */}
      {pettyCashAccount && (
        <PettyCashExpenseFormDialog
          isOpen={isFormOpen}
          onOpenChange={setIsFormOpen}
          pettyCashAccountId={parseInt(id, 10)}
          branchName={pettyCashAccount.branch_name}
          onSuccess={handleExpenseCreated}
        />
      )}
    </>
  );
}