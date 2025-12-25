'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import { getPettyCashAccountWithExpensesById } from '@/app/(protected)/Sale/branchexpense/actions/branchexpense';
import { PettyCashAccountWithExpenses } from '@/app/(protected)/Sale/branchexpense/types/branchexpenseTypes';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils/utils";
import PettyCashExpenseFormDialog from './PettyCashExpenseFormDialog';

export default function CashInHandPage() {
  const { id } = useParams<{ id: string }>();
  const [pettyCashAccount, setPettyCashAccount] = useState<PettyCashAccountWithExpenses | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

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

  const handleExpenseCreated = () => {
    setIsFormOpen(false);
    fetchAccountAndExpenses();
  };

  if (isLoading) {
    return (
      <div className="w-full max-w-7xl mx-auto p-4">
        <div className="flex items-center gap-4 mb-8">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-64" />
        </div>
        <Skeleton className="h-[400px] w-full" />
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
                <p className="font-semibold">Error</p>
                <p>{error}</p>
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
                <p>No petty cash account found.</p>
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
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div className="space-y-2">
            <Button asChild variant="outline" size="sm" className="mb-2">
              <Link href="/Sale/branchexpense">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to All Accounts
              </Link>
            </Button>
            <h1 className="text-2xl font-bold">
              Petty Cash Ledger - {pettyCashAccount.branch_name}
            </h1>
            <p className="text-lg text-green-600 font-semibold">
                Current Balance: {formatCurrency(Number(pettyCashAccount.balance))}
            </p>
          </div>
          <Button onClick={() => setIsFormOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" /> Add Expense
          </Button>
        </header>
        <Card className="w-full overflow-hidden mb-8">
            <CardHeader className="bg-muted/50">
                <CardTitle className="text-lg font-semibold">Funding History (Money In)</CardTitle>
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
                        {pettyCashAccount.fund_transfers.length === 0 ? (
                             <TableRow>
                                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                                    No funds have been transferred to this account yet.
                                </TableCell>
                            </TableRow>
                        ) : (
                            pettyCashAccount.fund_transfers.map((transfer) => (
                            <TableRow key={transfer.id}>
                                <TableCell>{formatDate(transfer.date)}</TableCell>
                                <TableCell>{transfer.from_account}</TableCell>
                                <TableCell>{transfer.notes || "N/A"}</TableCell>
                                <TableCell>{transfer.user}</TableCell>
                                <TableCell className="text-right font-medium text-green-600">
                                    {formatCurrency(Number(transfer.amount))}
                                </TableCell>
                            </TableRow>
                        )))}
                    </TableBody>
                    </Table>
                </div>

                <div className="md:hidden space-y-4 p-4">
                    {pettyCashAccount.fund_transfers.length === 0 ? (
                        <div className="text-center text-muted-foreground py-4">No funds transferred yet.</div>
                    ) : (
                        pettyCashAccount.fund_transfers.map((transfer) => (
                            <Card key={transfer.id} className="p-4">
                                <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="font-medium text-lg">Fund Transfer</h3>
                                    <p className="text-sm text-muted-foreground">From: {transfer.from_account}</p>
                                    <p className="text-sm text-muted-foreground">Date: {formatDate(transfer.date)}</p>
                                    {transfer.notes && <p className="text-sm mt-1">Notes: {transfer.notes}</p>}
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
        <Card className="w-full overflow-hidden">
            <CardHeader className="bg-muted/50">
                <CardTitle className="text-lg font-semibold">Expense History (Money Out)</CardTitle>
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
                                   - {formatCurrency(Number(expense.amount))}
                                </TableCell>
                            </TableRow>
                        )))}
                    </TableBody>
                    </Table>
                </div>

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