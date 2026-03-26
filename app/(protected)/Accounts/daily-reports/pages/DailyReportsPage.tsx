// app/(protected)/Accounts/features/daily-reports/pages/DailyReportsPage.tsx
"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, Coins, Landmark, BookCopy, Repeat2, BarChart3, ArrowLeft } from "lucide-react";

const reportItems = [
    {
        name: "Cash In Hand Report",
        icon: Coins,
        description: "Daily cash balance report by branch",
        path: "/Accounts/daily-reports/cash-in-hand",
    },
    {
        name: "Central Cash Ledger",
        icon: Landmark,
        description: "Central cash transaction history",
        path: "/Accounts/centralaccounts/central-cash-ledger",
    },
    {
        name: "Daily Sales Report",
        icon: BookCopy,
        description: "Sales performance by branch",
        path: "/Accounts/daily-reports/daily-sales",
    },
    {
        name: "Financial Summary",
        icon: Repeat2,
        description: "Branch financial summary",
        path: "/Accounts/daily-reports/financial-summary",
    },
    {
        name: "Transaction Log",
        icon: BarChart3,
        description: "All transaction records",
        path: "/Accounts/daily-reports/transaction-log",
    },
];

export default function DailyReportsPage() {
    const router = useRouter();
    const { can } = useAuth();

    const canView = can("view_report");

    if (!canView) {
        return (
            <div className="text-center py-12">
                <p className="text-muted-foreground">You don't have permission to view reports.</p>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                        <LayoutDashboard className="h-6 w-6 text-primary" />
                        Daily Reports
                    </h2>
                    <p className="text-muted-foreground text-sm">Monitor daily transactions and generate real-time reports</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {reportItems.map((item) => (
                    <Card
                        key={item.path}
                        className="cursor-pointer transition-all hover:scale-[1.02] hover:shadow-md"
                        onClick={() => router.push(item.path)}
                    >
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-base flex items-center gap-2">
                                <item.icon className="h-5 w-5 text-primary" />
                                {item.name}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">{item.description}</p>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}