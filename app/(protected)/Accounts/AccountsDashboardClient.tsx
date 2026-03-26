// app/(protected)/Accounts/AccountsDashboardClient.tsx
"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import Link from "next/link";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";

// Icons
import {
    LayoutDashboard,
    Landmark,
    Banknote,
    Smartphone,
    Coins,
    CreditCard,
    SendHorizontal,
    History,
    FileText,
    Eye,
    RefreshCw,
    TrendingUp,
    TrendingDown,
    Users,
    AlertCircle,
    DollarSign,
    ArrowLeftRight,
    Receipt,
    BarChart3,
} from "lucide-react";

// Core Components
import { StatsCard } from "./core/components/StatsCard";

// Types
import { DashboardData, AccountBalanceData, CashInHandEntry } from "./types/account-types";

// Feature Pages (to be implemented)
import CentralCashPage from "./centralaccounts/CentralCashPage";
import BankPage from "./bank/BankPage";
import BankAccountPage from "./bank/BankAccountPage";
import MFSAccountPage from "./MFSAccount/MFSAccountPage";
import CashAccountPage from "./CashAccount/CashAccountPage";
import PettyCashPage from "./PettyCash/PettyCashPage";
import PaymentTypePage from "./PaymentType/PaymentTypePage";
import TransfersPage from "./transfers/pages/TransfersPage";
import TransactionsPage from "./transfers/pages/TransactionsPage";
import ReportsDashboard from "./reports/ReportsDashboard/ReportsDashboard";
import AuditsPage from "./audits/pages/AuditsPage";
import DailyReportsPage from "./daily-reports/pages/DailyReportsPage";

// Server Actions (to be implemented)
import { getAccountBalances, getRecentTransfers, getCashInHand } from "./actions/dashboard-actions";
import { formatCurrency } from "@/lib/utils/utils";


export default function AccountsDashboardClient() {
    const { can, loading: authLoading } = useAuth();
    const [activeTab, setActiveTab] = useState("overview");
    const [balances, setBalances] = useState<AccountBalanceData | null>(null);
    const [recentTransfers, setRecentTransfers] = useState<any[]>([]);
    const [cashInHand, setCashInHand] = useState<CashInHandEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const canView = can("view_account") || can("view_transaction") || can("view_report");

    // Fetch dashboard data
    const fetchDashboardData = async () => {
        setLoading(true);
        try {
            const [balancesData, transfersData, cashData] = await Promise.all([
                getAccountBalances(),
                getRecentTransfers(),
                getCashInHand(new Date().toISOString().split("T")[0]),
            ]);
            setBalances(balancesData);
            setRecentTransfers(transfersData);
            setCashInHand(cashData);
        } catch (error) {
            console.error("Failed to fetch dashboard data:", error);
            toast.error("Failed to load dashboard data");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        if (!authLoading && canView) {
            fetchDashboardData();
        }
    }, [authLoading, canView]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchDashboardData();
    };

    if (authLoading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
        );
    }

    if (!canView) {
        return (
            <div className="flex flex-1 items-center justify-center p-4">
                <Card className="w-full max-w-md">
                    <CardContent className="pt-6">
                        <div className="text-center">
                            <div className="p-3 bg-destructive/10 rounded-full w-fit mx-auto mb-4">
                                <AlertCircle className="h-12 w-12 text-destructive" />
                            </div>
                            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
                            <p className="text-muted-foreground mb-4">
                                You do not have permission to access the Accounts module.
                            </p>
                            <Button asChild variant="outline">
                                <Link href="/dashboard">Back to Dashboard</Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // Calculate totals
    const totalBalance = balances?.total || 0;
    const hasNegativeCashFlow = false; // Would come from API

    return (
        <div className="w-full min-h-screen bg-background">
            {/* Header */}
            <div className="bg-background border-b sticky top-0 z-10">
                <div className="px-3 md:px-6 py-3 md:py-4">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <h1 className="text-lg md:text-2xl font-bold tracking-tight flex items-center gap-2">
                                <Landmark className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                                Accounts Management
                            </h1>
                            <p className="text-xs md:text-sm text-muted-foreground">
                                Manage accounts, transfers, transactions, and financial reports
                            </p>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleRefresh}
                            disabled={refreshing}
                            className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 md:mr-2 ${refreshing ? "animate-spin" : ""}`} />
                            <span className="hidden md:inline">Refresh</span>
                        </Button>
                    </div>

                    {/* Tab Navigation */}
                    <div className="flex flex-wrap gap-2">
                        <TabButton
                            active={activeTab === "overview"}
                            onClick={() => setActiveTab("overview")}
                            icon={<LayoutDashboard className="h-3.5 w-3.5" />}
                            label="Overview"
                        />
                        <TabButton
                            active={activeTab === "accounts"}
                            onClick={() => setActiveTab("accounts")}
                            icon={<Landmark className="h-3.5 w-3.5" />}
                            label="Accounts"
                        />
                        <TabButton
                            active={activeTab === "transfers"}
                            onClick={() => setActiveTab("transfers")}
                            icon={<ArrowLeftRight className="h-3.5 w-3.5" />}
                            label="Transfers"
                        />
                        <TabButton
                            active={activeTab === "transactions"}
                            onClick={() => setActiveTab("transactions")}
                            icon={<Receipt className="h-3.5 w-3.5" />}
                            label="Transactions"
                        />
                        <TabButton
                            active={activeTab === "reports"}
                            onClick={() => setActiveTab("reports")}
                            icon={<BarChart3 className="h-3.5 w-3.5" />}
                            label="Reports"
                        />
                        <TabButton
                            active={activeTab === "daily-reports"}
                            onClick={() => setActiveTab("daily-reports")}
                            icon={<FileText className="h-3.5 w-3.5" />}
                            label="Daily Reports"
                        />
                        <TabButton
                            active={activeTab === "audits"}
                            onClick={() => setActiveTab("audits")}
                            icon={<Eye className="h-3.5 w-3.5" />}
                            label="Audit Trail"
                        />
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="p-3 md:p-6">
                {/* Overview Tab */}
                {activeTab === "overview" && (
                    <div className="space-y-4">
                        {/* Balance Cards */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <StatsCard
                                title="Total Balance"
                                value={loading ? "..." : formatCurrency(totalBalance)}
                                icon={DollarSign}
                                color="primary"
                            />
                            <StatsCard
                                title="Bank Accounts"
                                value={loading ? "..." : formatCurrency(balances?.bankAccounts || 0)}
                                icon={Banknote}
                                color="blue"
                            />
                            <StatsCard
                                title="MFS Accounts"
                                value={loading ? "..." : formatCurrency(balances?.mfsAccounts || 0)}
                                icon={Smartphone}
                                color="green"
                            />
                            <StatsCard
                                title="Branch Cash"
                                value={loading ? "..." : formatCurrency(balances?.branchCash || 0)}
                                icon={Coins}
                                color="amber"
                            />
                        </div>

                        {/* Recent Transfers */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base flex items-center gap-2">
                                    <History className="h-4 w-4 text-primary" />
                                    Recent Transfers
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Latest account-to-account fund movements
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {loading ? (
                                    <div className="space-y-2">
                                        <Skeleton className="h-12 w-full" />
                                        <Skeleton className="h-12 w-full" />
                                        <Skeleton className="h-12 w-full" />
                                    </div>
                                ) : recentTransfers.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        <p className="text-sm">No recent transfers</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {recentTransfers.slice(0, 5).map((transfer) => (
                                            <div
                                                key={transfer.id}
                                                className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                                            >
                                                <div className="flex-1">
                                                    <p className="text-sm font-medium">
                                                        {transfer.from_account_display} → {transfer.to_account_display}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {new Date(transfer.date).toLocaleDateString()}
                                                    </p>
                                                </div>
                                                <p className="text-sm font-bold text-primary">
                                                    {formatCurrency(parseFloat(transfer.amount))}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Quick Actions */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base flex items-center gap-2">
                                    <SendHorizontal className="h-4 w-4 text-primary" />
                                    Quick Actions
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Common accounting operations
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="justify-start h-9 text-xs"
                                        onClick={() => setActiveTab("transfers")}
                                    >
                                        <SendHorizontal className="mr-2 h-3 w-3" />
                                        Create Transfer
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="justify-start h-9 text-xs"
                                        onClick={() => setActiveTab("accounts")}
                                    >
                                        <Landmark className="mr-2 h-3 w-3" />
                                        Manage Accounts
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="justify-start h-9 text-xs"
                                        onClick={() => setActiveTab("reports")}
                                    >
                                        <BarChart3 className="mr-2 h-3 w-3" />
                                        View Reports
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="justify-start h-9 text-xs"
                                        onClick={() => setActiveTab("audits")}
                                    >
                                        <Eye className="mr-2 h-3 w-3" />
                                        Audit Trail
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Other Tabs - Placeholders for now, will be implemented */}
                {activeTab === "accounts" && (
                    <div className="space-y-6">
                        <Tabs defaultValue="central-cash" className="w-full">
                            <TabsList className="grid grid-cols-2 md:grid-cols-7 gap-2">
                                <TabsTrigger value="central-cash">Central Cash</TabsTrigger>
                                <TabsTrigger value="banks">Banks</TabsTrigger>
                                <TabsTrigger value="bank-accounts">Bank Accounts</TabsTrigger>
                                <TabsTrigger value="mfs">MFS Accounts</TabsTrigger>
                                <TabsTrigger value="cash">Cash Accounts</TabsTrigger>
                                <TabsTrigger value="petty-cash">Petty Cash</TabsTrigger>
                                <TabsTrigger value="payment-types">Payment Types</TabsTrigger>
                            </TabsList>
                            <TabsContent value="central-cash" className="mt-4">
                                <CentralCashPage />
                            </TabsContent>
                            <TabsContent value="banks" className="mt-4">
                                <BankPage />
                            </TabsContent>
                            <TabsContent value="bank-accounts" className="mt-4">
                                <BankAccountPage />
                            </TabsContent>
                            <TabsContent value="mfs" className="mt-4">
                                <MFSAccountPage />
                            </TabsContent>
                            <TabsContent value="cash" className="mt-4">
                                <CashAccountPage />
                            </TabsContent>
                            <TabsContent value="petty-cash" className="mt-4">
                                <PettyCashPage />
                            </TabsContent>
                            <TabsContent value="payment-types" className="mt-4">
                                <PaymentTypePage />
                            </TabsContent>
                        </Tabs>
                    </div>
                )}
                {activeTab === "transfers" && (
                    <TransfersPage />
                )}
                {activeTab === "transactions" && (
                    <TransactionsPage />
                )}
                {activeTab === "reports" && (
                    <ReportsDashboard />
                )}
                {activeTab === "daily-reports" && (
                    <DailyReportsPage />
                )}
                {activeTab === "audits" && (
                    <AuditsPage />
                )}
            </div>
        </div>
    );
}

// Tab Button Component
function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
    return (
        <Button
            variant={active ? "default" : "ghost"}
            size="sm"
            onClick={onClick}
            className={`rounded-full h-8 px-3 text-xs ${active ? "bg-primary text-primary-foreground" : ""}`}
        >
            {icon}
            <span className="ml-1.5 hidden sm:inline">{label}</span>
        </Button>
    );
}