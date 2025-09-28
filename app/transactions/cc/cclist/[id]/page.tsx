import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { notFound } from "next/navigation";
import { getCentralCash, getCentralCashLedger } from "@/app/transactions/cc/actions/ccactions";
import { CentralCashTransaction } from "@/app/transactions/cc/types/cctypes";
import { formatCurrency, formatDateOnly, formatTimeOnly } from '@/lib/utils/utils';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from "lucide-react";

export default async function CentralCashDetailPage({ params }: { params: { id: string } }) {
  const accountId = Number(params.id);

  if (isNaN(accountId)) {
    return notFound();
  }

  try {
    const [account, ledger] = await Promise.all([
      getCentralCash(accountId),
      getCentralCashLedger(accountId),
    ]);

    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto bg-background text-foreground">
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <Button asChild variant="outline" size="sm" className="mb-4">
              <Link href="/transactions/cc/">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to All Central Cash
              </Link>
            </Button>
            <h1 className="text-3xl font-bold">{account.name}</h1>
            <p className="text-muted-foreground">
              Transaction history and current balance for this account.
            </p>
          </div>
          <div className="text-right pt-4">
            <p className="text-sm text-muted-foreground">Current Balance</p>
            <p className="text-2xl font-bold">{formatCurrency(account.balance)}</p>
          </div>
        </header>

        <Card className="max-w-4xl mx-auto">
          <CardContent>
            <h3 className="text-lg font-semibold mb-4">Transaction History</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ledger.length > 0 ? (
                  ledger.map((tx: CentralCashTransaction) => (
                    <TableRow key={`${tx.type}-${tx.id}`}>
                      <TableCell>{formatDateOnly(tx.date)}</TableCell>
                      <TableCell className="text-muted-foreground">{formatTimeOnly(tx.date)}</TableCell>
                      <TableCell>
                        <Badge variant={tx.type === 'deposit' ? 'default' : 'destructive'}>
                          {tx.type}
                        </Badge>
                      </TableCell>
                      <TableCell>{tx.user_email}</TableCell>
                      <TableCell>{tx.notes || 'N/A'}</TableCell>
                      <TableCell className={`text-right font-medium ${tx.type === 'deposit' ? 'text-green-600' : 'text-red-600'}`}>
                        {tx.type === 'deposit' ? '+' : '-'}
                        {formatCurrency(tx.amount)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">
                      No transactions found for this account.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    );
  } catch (error) {
    console.error("Failed to fetch account details:", error);
    return (
      <div className="p-8 text-center text-red-600">
        <h2 className="text-xl font-bold">Could not load account details.</h2>
        <p>The account may not exist or there was a server error.</p>
      </div>
    )
  }
}