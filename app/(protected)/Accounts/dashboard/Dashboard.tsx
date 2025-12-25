// /Accounts/dashboard/page.tsx - UPDATED FOR NEW PERMISSIONS

import { Metadata } from "next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
import { AppSidebar } from "@/components/app-sidebar"; // Added AppSidebar
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"; // Added Sidebar components
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"; // Added Breadcrumb components
import { Separator } from "@/components/ui/separator"; // Added Separator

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

// QuickNavigation remains a static functional component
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
        href="/Accounts/daily-reports"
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
        href="/Accounts/accountaudits"
        className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
      >
        All Transactions
      </a>
    </CardContent>
  </Card>
);

// This Page component remains an Async Server Component
export default async function AccountsDashboardPage() {
  const { balances, recentTransfers, cashInHand, currentUser } =
    await getDashboardData();

  const userGroups = currentUser?.groups?.map((group) => group.name) ?? [];
  const isSuperuser = currentUser?.is_superuser ?? false; 
  // No explicit 'Accountant' department specific restricted view here for now,
  // as the full dashboard implies higher-level financial oversight.
  // Users in the 'Accountant' department with 'User' group role will fall under the permission denied.

  // --- NEW ACCESS CHECK ---
  // Allow Superusers, 'Admin' group, or 'Manager' group access to the full dashboard.
  const hasFullAccountsDashboardAccess =
    isSuperuser ||
    userGroups.includes("Admin") ||
    userGroups.includes("Manager");

  const formatCurrency = (value: number) => `Tk ${value.toFixed(2)}`;

  return (
    <SidebarProvider> {/* Added SidebarProvider */}
      <AppSidebar /> {/* Added AppSidebar */}
      <SidebarInset> {/* Added SidebarInset */}
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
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
                  <BreadcrumbPage>Accounts Overview</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        {/* Conditional rendering for the main dashboard content */}
        {!hasFullAccountsDashboardAccess ? (
          <div className="flex flex-1 items-center justify-center p-4">
            <p className="text-lg text-muted-foreground">You do not have permission to view this page.</p>
          </div>
        ) : (
          <main className="flex flex-1 flex-col gap-4 p-4 pt-0 overflow-y-auto">
            {/* --- Row 1: Summary Cards --- */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader><CardTitle>Total Cash & Bank Balance</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">
                    {balances?.total !== undefined ? formatCurrency(balances.total) : 'N/A'}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>In Bank Accounts</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">
                    {balances?.bankAccounts !== undefined ? formatCurrency(balances.bankAccounts) : 'N/A'}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>In MFS Accounts</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">
                    {balances?.mfsAccounts !== undefined ? formatCurrency(balances.mfsAccounts) : 'N/A'}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Total Branch Cash</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">
                    {balances?.branchCash !== undefined ? formatCurrency(balances.branchCash) : 'N/A'}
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
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}