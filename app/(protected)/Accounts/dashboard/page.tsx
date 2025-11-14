import { Metadata } from "next";
import { AppSidebar } from "@/components/app-sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  fetchAccountBalances,
  fetchCashInHandReport,
  fetchCurrentUser,
  fetchRecentTransfers,
} from "../actions/DashboardActions";
import {
  AccountBalanceData,
  CashInHandData,
  RecentTransfer,
  UserData,
} from "../types/DashboardTypes";
import { AssetDistributionPieChart } from "../components/charts/asset-distribution-pie-chart";
import { format } from "date-fns";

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
        Account Transfers
      </a>
      <a
        href="/Accounts/bank"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        Bank Accounts
      </a>
      <a
        href="/Accounts/expenses"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        Record Expense
      </a>
      <a
        href="/Accounts/incomes"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        Record Income
      </a>
      {/* New Links */}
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
        href="/Accounts/transactions"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        All Transactions
      </a>
      <a
        href="/Accounts/transfers"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        Fund Transfers
      </a>
    </CardContent>
  </Card>
);

export default async function Page() {
  const { balances, recentTransfers, cashInHand, currentUser } =
    await getDashboardData();

  const userRoles = currentUser?.groups?.map((group) => group.name) ?? [];
  const isAdminOrManager =
    userRoles.includes("Admin") || userRoles.includes("Manager");

  if (!isAdminOrManager) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p>You do not have permission to view this page.</p>
      </div>
    );
  }

  const formatCurrency = (value: number) => `Tk ${value.toFixed(2)}`;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="#">Dashboard</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Financial Overview</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <main className="flex flex-1 flex-col gap-4 p-4 pt-0 overflow-y-auto">
          {/* --- Row 1: Summary Cards --- */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader>
                <CardTitle>Total Cash & Bank Balance</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {formatCurrency(balances.total)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>In Bank Accounts</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {formatCurrency(balances.bankAccounts)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>In MFS Accounts</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {formatCurrency(balances.mfsAccounts)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Total Branch Cash</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {formatCurrency(balances.branchCash)}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* --- Row 2: Charts and Recent Activity --- */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Asset Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <AssetDistributionPieChart data={balances} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Recent Fund Transfers</CardTitle>
              </CardHeader>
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
                          <TableCell className="font-medium text-xs">
                            {t.from_account}
                          </TableCell>
                          <TableCell className="font-medium text-xs">
                            {t.to_account}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(parseFloat(t.amount))}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center">
                          No recent transfers
                        </TableCell>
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
                        <TableCell className="font-medium">
                          {item.branch}
                        </TableCell>
                        <TableCell>
                          {formatCurrency(item.opening_balance)}
                        </TableCell>
                        <TableCell className="text-green-600">
                          {formatCurrency(item.received_amount)}
                        </TableCell>
                        <TableCell className="text-red-600">
                          {formatCurrency(item.deposit_amount)}
                        </TableCell>
                        <TableCell className="font-bold">
                          {formatCurrency(item.closing_balance)}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center">
                        No cash activity reported today
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <QuickNavigation />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}