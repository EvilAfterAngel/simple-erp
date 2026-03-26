// app/(protected)/Accounts/centralaccounts/CashAccountPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

// Icons
import { Banknote, Search, Loader2, ArrowRightLeft } from "lucide-react";

// Types
import { CashAccount } from "../types/account-types";

// Actions
import { getCashAccounts, getAllCentralCashes } from "../actions/account-actions";

export default function CashAccountPage() {
    const router = useRouter();
    const { can } = useAuth();
    const [accounts, setAccounts] = useState<CashAccount[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [centralCashAccounts, setCentralCashAccounts] = useState<any[]>([]);

    // Dialog state
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedAccount, setSelectedAccount] = useState<CashAccount | null>(null);
    const [transferAmount, setTransferAmount] = useState<string>("");
    const [selectedCentralCash, setSelectedCentralCash] = useState<string>("");
    const [notes, setNotes] = useState<string>("");

    const canTransfer = can("add_accounttransfer");

    const fetchAccounts = useCallback(async () => {
        setLoading(true);
        try {
            const [cashAccountsData, centralCashData] = await Promise.all([
                getCashAccounts(),
                getAllCentralCashes(),
            ]);
            setAccounts(cashAccountsData);
            setCentralCashAccounts(centralCashData);
        } catch (error) {
            toast.error("Failed to fetch branch cash accounts");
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

    const openCollectCashDialog = (account: CashAccount) => {
        if (!canTransfer) {
            toast.error("You don't have permission to create transfers");
            return;
        }

        if (centralCashAccounts.length === 0) {
            toast.error("No Central Cash account found. Please create one first.");
            return;
        }

        if (parseFloat(account.balance) === 0) {
            toast.error("This branch has no cash to collect.");
            return;
        }

        setSelectedAccount(account);
        setTransferAmount("");
        setSelectedCentralCash(centralCashAccounts[0]?.id.toString() || "");
        setNotes("");
        setIsDialogOpen(true);
    };

    const handleConfirmTransfer = () => {
        if (!selectedAccount) return;

        const amount = parseFloat(transferAmount);
        const currentBalance = parseFloat(selectedAccount.balance);

        if (isNaN(amount) || amount <= 0) {
            toast.error("Please enter a valid amount");
            return;
        }

        if (amount > currentBalance) {
            toast.error(`Amount cannot exceed current balance of ${formatCurrency(selectedAccount.balance)}`);
            return;
        }

        const selectedCentral = centralCashAccounts.find(c => c.id.toString() === selectedCentralCash);
        if (!selectedCentral) {
            toast.error("Please select a central cash account");
            return;
        }

        const branchId = selectedAccount.branch_details?.id || selectedAccount.branch;
        if (!branchId) {
            toast.error("Could not identify the branch ID for this account.");
            return;
        }

        const params = new URLSearchParams({
            branch_id: branchId.toString(),
            from_type: "Cash",
            from_name: selectedAccount.branch_name,
            amount: transferAmount,
            to_type: "Central Cash",
            to_name: selectedCentral.name,
            notes: notes,
        });

        setIsDialogOpen(false);
        router.push(`/Accounts/transfers/create?${params.toString()}`);
    };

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
                <h2 className="text-2xl font-bold">Branch Cash Accounts</h2>
                <p className="text-muted-foreground text-sm">View all branch main cash drawers. Use "Collect Cash" to transfer funds to Central Cash (safe).</p>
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
                                <TableHead className="text-right">Balance (TK)</TableHead>
                                {canTransfer && <TableHead className="text-right pr-6">Actions</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={canTransfer ? 3 : 2} className="text-center py-8">
                                        <div className="flex items-center justify-center gap-2">
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            <span>Loading accounts...</span>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : filteredAccounts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={canTransfer ? 3 : 2} className="text-center py-8 text-muted-foreground">
                                        {searchTerm ? "No matching branches found." : "No cash accounts found."}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredAccounts.map((account) => (
                                    <TableRow key={account.id} className="hover:bg-muted/30">
                                        <TableCell className="font-medium pl-6">
                                            <div className="flex items-center gap-2">
                                                <Banknote className="h-4 w-4 text-primary" />
                                                {account.branch_name}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right font-mono font-semibold">
                                            {formatCurrency(account.balance)}
                                        </TableCell>
                                        {canTransfer && (
                                            <TableCell className="text-right pr-6">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-8 gap-1.5 hover:bg-primary hover:text-primary-foreground transition-colors"
                                                    onClick={() => openCollectCashDialog(account)}
                                                    disabled={parseFloat(account.balance) === 0}
                                                >
                                                    <ArrowRightLeft className="h-3.5 w-3.5" />
                                                    Collect Cash
                                                </Button>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Collect Cash Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Collect Cash from Branch</DialogTitle>
                        <DialogDescription>
                            Transfer cash from <strong>{selectedAccount?.branch_name}</strong> to Central Cash.
                            Current balance: <strong>{selectedAccount && formatCurrency(selectedAccount.balance)}</strong>
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="amount">Amount to Transfer *</Label>
                            <Input
                                id="amount"
                                type="number"
                                step="0.01"
                                min="0.01"
                                max={selectedAccount ? parseFloat(selectedAccount.balance) : undefined}
                                placeholder="Enter amount"
                                value={transferAmount}
                                onChange={(e) => setTransferAmount(e.target.value)}
                            />
                            <p className="text-xs text-muted-foreground">
                                Available: {selectedAccount && formatCurrency(selectedAccount.balance)}
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="centralCash">Destination Central Cash *</Label>
                            <Select value={selectedCentralCash} onValueChange={setSelectedCentralCash}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select central cash account" />
                                </SelectTrigger>
                                <SelectContent>
                                    {centralCashAccounts.map((cash) => (
                                        <SelectItem key={cash.id} value={cash.id.toString()}>
                                            {cash.name} - {formatCurrency(cash.balance)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="notes">Notes (Optional)</Label>
                            <Textarea
                                id="notes"
                                placeholder="e.g., Daily collection, Partial collection, etc."
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleConfirmTransfer}>
                            Continue to Transfer
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}