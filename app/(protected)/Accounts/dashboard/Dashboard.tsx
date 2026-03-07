// /Accounts/dashboard/Dashboard.tsx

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
  // UserData is removed here to favor the global User type
} from "../types/DashboardTypes";

// IMPORT the global User type
import { User } from "@/types/user"; 

import { AssetDistributionPieChart } from "../components/charts/asset-distribution-pie-chart";
import { format } from "date-fns";
import { AppSidebar } from "@/components/app-sidebar"; 
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"; 
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"; 
import { Separator } from "@/components/ui/separator"; 

// Update the return type to use 'User | null'
async function getDashboardData(): Promise<{
  balances: AccountBalanceData;
  recentTransfers: RecentTransfer[];
  cashInHand: CashInHandData[];
  currentUser: User | null; 
}> {
  const today = format(new Date(), "yyyy-MM-dd");
  const [balances, recentTransfers, cashInHand, currentUser] =
    await Promise.all([
      fetchAccountBalances(),
      fetchRecentTransfers(),
      fetchCashInHandReport(today),
      fetchCurrentUser(), // This now returns User | null
    ]);

  return { balances, recentTransfers, cashInHand, currentUser: currentUser as User | null };
}

export const metadata: Metadata = {
  title: "Financial Dashboard | Transactions Overview",
  description:
    "A high-level overview of the company's financial status, including total cash, asset distribution, recent fund transfers, and daily branch cash reports.",
};

// --- NEW DYNAMIC QUICK NAVIGATION ---
const QuickNavigation = ({ allowedRoutes, isSuperuser }: { allowedRoutes: string[], isSuperuser: boolean }) => {
  const navLinks = [
    { href: "/Accounts/account-transfers", label: "Fund Transfers" },
    { href: "/Accounts/bank", label: "Bank Accounts" },
    { href: "/Accounts/central-cash", label: "Central Cash" },
    { href: "/Accounts/daily-reports", label: "Daily Reports" },
    { href: "/Accounts/payment-transaction", label: "Payment Transaction" },
    { href: "/Accounts/reports", label: "All Reports" },
    { href: "/Accounts/accountaudits", label: "All Transactions" },
  ];

  const checkAccess = (path: string) => {
    if (isSuperuser) return true;
    // Added type ': string' to pattern to fix error 7006
    return allowedRoutes.some((pattern: string) => {
      const regex = new RegExp('^' + pattern.replace(/\[.*?\]/g, '[^/]+') + '$');
      return regex.test(path);
    });
  };

  const visibleLinks = navLinks.filter(link => checkAccess(link.href));

  if (visibleLinks.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Navigation</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {visibleLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="flex items-center justify-center p-3 bg-background rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium text-center"
          >
            {link.label}
          </a>
        ))}
      </CardContent>
    </Card>
  );
};

export default async function AccountsDashboardPage() {
  const { balances, recentTransfers, cashInHand, currentUser } =
    await getDashboardData();

  const isSuperuser = currentUser?.is_superuser ?? false;
  // currentUser is now recognized as global User type, so allowedRoutes exists
  const allowedRoutes = currentUser?.allowedRoutes ?? [];

  const hasRouteAccess = (path: string) => {
    if (isSuperuser) return true;
    // Added type ': string' to pattern to fix error 7006
    return allowedRoutes.some((pattern: string) => {
      const regex = new RegExp('^' + pattern.replace(/\[.*?\]/g, '[^/]+') + '$');
      return regex.test(path);
    });
  };

  const hasFullAccountsDashboardAccess = hasRouteAccess('/Accounts/dashboard');

  const formatCurrency = (value: number) => `Tk ${value.toFixed(2)}`;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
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

            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader><CardTitle>Asset Distribution</CardTitle></CardHeader>
                <CardContent>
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

            <QuickNavigation 
              allowedRoutes={allowedRoutes} 
              isSuperuser={isSuperuser} 
            />
          </main>
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}