'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getPettyCashAccountWithExpensesById } from '@/app/pos/branchexpense/actions/branchexpense';
import { PettyCashAccountWithExpenses } from '@/app/pos/branchexpense/types/branchexpenseTypes';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils/utils";

export default function PettyCashExpenseListPage() {
  const { id } = useParams<{ id: string }>();
  const [pettyCashAccount, setPettyCashAccount] = useState<PettyCashAccountWithExpenses | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAccountAndExpenses = async () => {
      setIsLoading(true);
      setError(null);

      try {
        if (!id) {
          setError("Petty Cash Account ID is missing.");
          setIsLoading(false); // Stop loading if no ID
          return;
        }

        const accountId = parseInt(id, 10);
        if (isNaN(accountId)) {
          setError("Invalid Petty Cash Account ID.");
          setIsLoading(false); // Stop loading on invalid ID
          return;
        }

        // FIXED: Call the correct function to fetch the account and all its associated expenses.
        const data = await getPettyCashAccountWithExpensesById(accountId);
        setPettyCashAccount(data);

      } catch (e: any) {
        console.error("Error fetching petty cash account and expenses:", e);
        setError(e.message || "Failed to load petty cash account and expenses.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchAccountAndExpenses();
  }, [id]);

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

  if (isLoading) {
    return (
      <div className="w-full max-w-6xl mx-auto p-4 bg-background text-foreground">
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div className="space-y-2">
            <Button asChild variant="outline" size="sm" className="mb-2">
              <Link href="/pos/branchexpense">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to All Accounts
              </Link>
            </Button>
            <Skeleton className="h-8 w-48" />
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
  if (error) {
    return (
      <div className="w-full max-w-6xl mx-auto p-4 bg-background text-foreground">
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
            <div className="py-8 text-center text-red-500">{error}</div>
          </CardContent>
        </Card>
      </div>
    );
  }
  if (!pettyCashAccount) {
    return (
      <div className="w-full max-w-6xl mx-auto p-4 bg-background text-foreground">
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
            <CardTitle className="text-lg font-semibold">Petty Cash Account Not Found</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="py-8 text-center text-muted-foreground">Petty cash account not found.</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto p-4 bg-background text-foreground">
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div className="space-y-2">
          <Button asChild variant="outline" size="sm" className="mb-2">
            <Link href="/pos/branchexpense">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to All Accounts
            </Link>
          </Button>
          <h1 className="text-2xl font-bold">Petty Cash Expenses - {pettyCashAccount.branch_name}</h1>
        </div>
      </header>

      {/* Desktop Table (full columns) */}
      <div className="hidden md:block rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Created At</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pettyCashAccount.expenses.map((expense) => (
              <TableRow key={expense.id}>
                <TableCell className="font-medium">{expense.id}</TableCell>
                <TableCell>{expense.name}</TableCell>
                <TableCell>{expense.notes || "No notes"}</TableCell>
                <TableCell>{formatDate(expense.date)}</TableCell>
                <TableCell className="text-right font-medium">{formatCurrency(Number(expense.amount))}</TableCell>
                <TableCell>{formatDateTime(expense.pettycash_created_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Table (simplified) */}
      <div className="md:hidden space-y-4">
        {pettyCashAccount.expenses.map((expense) => (
          <Card key={expense.id} className="p-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-medium">{expense.name}</h3>
                <p className="text-sm text-muted-foreground">{formatDate(expense.date)}</p>
                {expense.notes && <p className="text-sm mt-1">{expense.notes}</p>}
              </div>
              <div className="text-right font-medium">
                {formatCurrency(Number(expense.amount))}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-4 text-sm text-gray-500 flex flex-col sm:flex-row justify-between gap-2">
        <div>
          Showing {pettyCashAccount.expenses.length} expenses
        </div>
        <div>
          Current Fund Balance: {formatCurrency(Number(pettyCashAccount.balance))}
        </div>
      </div>
    </div>
  );
}