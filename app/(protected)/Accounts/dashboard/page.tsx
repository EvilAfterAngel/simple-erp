import { Metadata } from "next";
import { Card,CardContent,CardHeader,CardTitle,} from "@/components/ui/card";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow,} from "@/components/ui/table";
import { fetchAccountBalances,fetchCashInHandReport,fetchCurrentUser,fetchRecentTransfers,} from "../actions/DashboardActions";
import { AccountBalanceData,CashInHandData,RecentTransfer,UserData,} from "../types/DashboardTypes";
import { AssetDistributionPieChart } from "../components/charts/asset-distribution-pie-chart";
import { format } from "date-fns";
import { DashboardClientWrapper } from "./DashboardClientWrapper";

async function getDashboardData(): Promise<{
  balances: AccountBalanceData;
  recentTransfers: RecentTransfer[];
  cashInHand: CashInHandData[];
  currentUser: UserData | null;
}> {
  const today = format(new Date(), "yyyy-MM-dd");
  const [balances, recentTransfers, cashInHand, currentUser] =
    await Promise.all([
      fetchAccountBalances(),
      fetchRecentTransfers(),
      fetchCashInHandReport(today),
      fetchCurrentUser(),
    ]);

  return { balances, recentTransfers, cashInHand, currentUser };
}

export const metadata: Metadata = {
  title: "Financial Dashboard | Transactions Overview",
  description:
    "A high-level overview of the company's financial status, including total cash, asset distribution, recent fund transfers, and daily branch cash reports.",
};

// QuickNavigation remains a static functional component (no state needed)
const QuickNavigation = () => (
  <Card>
    <CardHeader>
      <CardTitle>Quick Navigation</CardTitle>
    </CardHeader>
    <CardContent className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
      {/* Existing Links */}
      <a
        href="/Accounts/account-transfers"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        Fund Transfers
      </a>
      <a
        href="/Accounts/bank"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        Bank Accounts
      </a>
      <a
        href="/Accounts/central-cash"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        Central Cash
      </a>
      <a
        href="/Accounts/Daily-Reports"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        Daily Reports
      </a>
      <a
        href="/Accounts/payment-transaction"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        Payment Transaction
      </a>
      <a
        href="/Accounts/reports"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        All Reports
      </a>
      <a
        href="/Accounts/reports/transactions"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        All Transactions
      </a>
    </CardContent>
  </Card>
);

// This Page component remains an Async Server Component
export default async function Page() {
  const { balances, recentTransfers, cashInHand, currentUser } =
    await getDashboardData();

  const userRoles = currentUser?.groups?.map((group) => group.name) ?? [];
  const isAdminOrManager =
    userRoles.includes("Administrator Admin") || userRoles.includes("Manager");

  if (!isAdminOrManager) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p>You do not have permission to view this page.</p>
      </div>
    );
  }

  const formatCurrency = (value: number) => `Tk ${value.toFixed(2)}`;

  // The structure now renders the content (which is static data presentation)
  // and passes it as children to the ClientWrapper, which handles the dynamic sidebar structure.
  return (
    <DashboardClientWrapper>
        {/* Header moved into DashboardClientWrapper, so we only put the main content here */}
        <main className="flex flex-1 flex-col gap-4 p-4 pt-0 overflow-y-auto">
            
            {/* --- Row 1: Summary Cards --- */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* IMPORTANT: Added defensive checks for data structure */}
                <Card>
                    <CardHeader><CardTitle>Total Cash & Bank Balance</CardTitle></CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold">
                            {balances?.total ? formatCurrency(balances.total) : 'N/A'}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>In Bank Accounts</CardTitle></CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold">
                            {balances?.bankAccounts ? formatCurrency(balances.bankAccounts) : 'N/A'}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>In MFS Accounts</CardTitle></CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold">
                            {balances?.mfsAccounts ? formatCurrency(balances.mfsAccounts) : 'N/A'}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>Total Branch Cash</CardTitle></CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold">
                            {balances?.branchCash ? formatCurrency(balances.branchCash) : 'N/A'}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* --- Row 2: Charts and Recent Activity --- */}
            <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                    <CardHeader><CardTitle>Asset Distribution</CardTitle></CardHeader>
                    <CardContent>
                        {/* Ensure balances is defined before passing */}
                        {balances ? <AssetDistributionPieChart data={balances} /> : <p>Data unavailable</p>}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>Recent Fund Transfers</CardTitle></CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>From</TableHead>
                                    <TableHead>To</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recentTransfers.length > 0 ? (
                                    recentTransfers.map((t) => (
                                        <TableRow key={t.id}>
                                            <TableCell className="font-medium text-xs">{t.from_account}</TableCell>
                                            <TableCell className="font-medium text-xs">{t.to_account}</TableCell>
                                            <TableCell className="text-right">
                                                {formatCurrency(parseFloat(t.amount))}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={3} className="text-center">No recent transfers</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>

            {/* --- Row 3: Daily Cash In Hand Report --- */}
            <Card>
                <CardHeader>
                    <CardTitle>
                        Daily Branch Cash Report ({format(new Date(), "PPP")})
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Branch</TableHead>
                                <TableHead>Opening Balance</TableHead>
                                <TableHead>Cash Received</TableHead>
                                <TableHead>Cash Deposited</TableHead>
                                <TableHead>Closing Balance</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {cashInHand.length > 0 ? (
                                cashInHand.map((item) => (
                                    <TableRow key={item.branch}>
                                        <TableCell className="font-medium">{item.branch}</TableCell>
                                        <TableCell>{formatCurrency(item.opening_balance)}</TableCell>
                                        <TableCell className="text-green-600">{formatCurrency(item.received_amount)}</TableCell>
                                        <TableCell className="text-red-600">{formatCurrency(item.deposit_amount)}</TableCell>
                                        <TableCell className="font-bold">{formatCurrency(item.closing_balance)}</TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center">No cash activity reported today</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <QuickNavigation />
        </main>
    </DashboardClientWrapper>
  );
}