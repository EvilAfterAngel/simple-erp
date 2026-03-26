// app/(protected)/Accounts/features/accounts/pages/PettyCashPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// Icons
import { Coins, Search, Loader2 } from "lucide-react";
import { getPettyCashAccounts } from "../actions/account-actions";
import { PettyCashAccount } from "../types/account-types";


export default function PettyCashPage() {
    const { can } = useAuth();
    const [accounts, setAccounts] = useState<PettyCashAccount[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    const fetchAccounts = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getPettyCashAccounts();
            setAccounts(data);
        } catch (error) {
            toast.error("Failed to fetch petty cash accounts");
            console.error("Fetch error:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAccounts();
    }, [fetchAccounts]);

    const filteredAccounts = accounts.filter(acc =>
        acc.branch_name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const formatCurrency = (amount: string) => {
        return new Intl.NumberFormat("en-BD", {
            style: "currency",
            currency: "BDT",
            minimumFractionDigits: 2,
        }).format(parseFloat(amount));
    };

    return (
        <div className="w-full max-w-7xl mx-auto">
            <div className="mb-6">
                <h2 className="text-2xl font-bold">Petty Cash Accounts</h2>
                <p className="text-muted-foreground text-sm">View all branch petty cash funds</p>
            </div>

            {/* Search Bar */}
            <div className="relative w-full md:w-72 mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search branch..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <Card>
                <CardHeader className="pb-3">
                    <div className="flex justify-between items-center">
                        <CardTitle className="text-lg">Accounts ({filteredAccounts.length})</CardTitle>
                        <button
                            onClick={fetchAccounts}
                            className="text-xs text-muted-foreground hover:text-primary transition-colors"
                        >
                            Refresh List
                        </button>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-6">Branch Name</TableHead>
                                <TableHead className="text-right pr-6">Balance (TK)</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={2} className="text-center py-8">
                                        <div className="flex items-center justify-center gap-2">
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            <span>Loading accounts...</span>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : filteredAccounts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={2} className="text-center py-8 text-muted-foreground">
                                        {searchTerm ? "No matching branches found." : "No petty cash accounts found."}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredAccounts.map((account) => (
                                    <TableRow key={account.id} className="hover:bg-muted/30">
                                        <TableCell className="font-medium pl-6">
                                            <div className="flex items-center gap-2">
                                                <Coins className="h-4 w-4 text-primary" />
                                                {account.branch_name}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right pr-6 font-mono font-semibold">
                                            {formatCurrency(account.balance)}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}