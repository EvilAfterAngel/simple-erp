// app/transactions/account-transfers/account-transfer-form.tsx
"use client";

import * as React from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Branch } from "@/app/pos/branch/types/branchtypes";
import { User } from "@/lib/auth";
import { createAccountTransfer, getBankAccounts, getCashAccounts, getCentralCashes, getMFSAccounts, getPettyCashAccounts } from "./actions/AllAccounts";
import { CreateAccountTransferPayload } from "./types/AllAccounts.types"; 

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface FormAccount {
    value: string;
    label: string;
    type: string;
    details: {
        name?: string;
        account_number?: string;
    };
}

const formSchema = z.object({
    branchId: z.string().min(1, "You must select an initiating branch."),
    amount: z.coerce.number().positive("Amount must be a positive number."),
    fromAccountValue: z.string().min(1, "Source account is required."),
    toAccountValue: z.string().min(1, "Destination account is required."),
    notes: z.string().optional(),
}).refine((data) => data.fromAccountValue !== data.toAccountValue, {
    message: "Source and destination accounts cannot be the same.",
    path: ["toAccountValue"],
});

type AccountTransferFormValues = z.infer<typeof formSchema>;

interface AccountTransferFormProps {
    branches: Branch[];
    userData: User | null;
}

export function AccountTransferForm({ branches, userData }: AccountTransferFormProps) {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    
    const [globalAccounts, setGlobalAccounts] = React.useState<FormAccount[]>([]);
    const [branchAccounts, setBranchAccounts] = React.useState<FormAccount[]>([]);
    const [isLoadingGlobal, setIsLoadingGlobal] = React.useState(true);
    const [isLoadingBranch, setIsLoadingBranch] = React.useState(false);

    const defaultBranchId = userData?.branch?.id?.toString();

    const form = useForm<AccountTransferFormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            branchId: defaultBranchId || "",
            amount: 0,
            fromAccountValue: "",
            toAccountValue: "",
            notes: "",
        },
    });

    const selectedBranchId = form.watch("branchId");
    const fromAccountValue = form.watch("fromAccountValue");
    const toAccountValue = form.watch("toAccountValue");

    React.useEffect(() => {
        const fetchGlobalAccounts = async () => {
            setIsLoadingGlobal(true);
            try {
                const [centralCash, bank, mfs] = await Promise.all([
                    getCentralCashes(),
                    getBankAccounts(),
                    getMFSAccounts(),
                ]);
                const allGlobal: FormAccount[] = [];
                (centralCash || []).forEach(acc => allGlobal.push({ 
                    value: `centralcash-${acc.id}`, 
                    label: `Central Cash: ${acc.name}`, 
                    type: 'Central Cash', 
                    details: { name: acc.name } 
                }));
                (bank || []).forEach(acc => allGlobal.push({ 
                    value: `bankaccount-${acc.id}`, 
                    label: `Bank: ${acc.account_name}`, 
                    type: 'Bank Transfer', 
                    details: { name: acc.account_name } 
                }));
                (mfs || []).forEach(acc => allGlobal.push({ 
                    value: `mfsaccount-${acc.id}`, 
                    label: `MFS: ${acc.provider_name} (${acc.account_number})`, 
                    type: 'Mobile Payment', 
                    details: { name: acc.provider_name, account_number: acc.account_number } 
                }));
                setGlobalAccounts(allGlobal);
            } catch (error) {
                console.error("Global Accounts Fetch Error:", error);
                toast.error("Failed to load global accounts. Please check the console.");
            } finally {
                setIsLoadingGlobal(false);
            }
        };
        fetchGlobalAccounts();
    }, []);

    React.useEffect(() => {
        form.resetField("fromAccountValue");
        form.resetField("toAccountValue");
        if (!selectedBranchId) { 
            setBranchAccounts([]); 
            return; 
        }
        
        const fetchBranchAccounts = async () => {
            setIsLoadingBranch(true);
            try {
                const [cash, pettyCash] = await Promise.all([
                    getCashAccounts({ branch: selectedBranchId }),
                    getPettyCashAccounts({ branch: selectedBranchId }),
                ]);
                const allBranch: FormAccount[] = [];
                (cash || []).forEach(acc => allBranch.push({ 
                    value: `cashaccount-${acc.id}`, 
                    label: `Branch Main Drawer: ${acc.branch_name}`, 
                    type: 'Cash', 
                    details: { name: acc.branch_name } 
                }));
                (pettyCash || []).forEach(acc => allBranch.push({ 
                    value: `pettycashaccount-${acc.id}`, 
                    label: `Branch Petty Cash: ${acc.branch_name}`, 
                    type: 'Petty Cash', 
                    details: { name: acc.branch_name } 
                }));
                setBranchAccounts(allBranch);
            } catch (error) {
                console.error("Branch Accounts Fetch Error:", error);
                toast.error("Failed to load branch accounts. Please check the console.");
            } finally {
                setIsLoadingBranch(false);
            }
        };
        fetchBranchAccounts();
    }, [selectedBranchId, form]);

    const allAvailableAccounts = React.useMemo(() => {
        return [...globalAccounts, ...branchAccounts].sort((a, b) => a.label.localeCompare(b.label));
    }, [globalAccounts, branchAccounts]);
    
    const fromAccountOptions = React.useMemo(() => {
        if (!toAccountValue) return allAvailableAccounts;
        return allAvailableAccounts.filter(acc => acc.value !== toAccountValue);
    }, [allAvailableAccounts, toAccountValue]);

    const toAccountOptions = React.useMemo(() => {
        if (!fromAccountValue) return allAvailableAccounts;
        
        const fromAccount = allAvailableAccounts.find(acc => acc.value === fromAccountValue);
        if (!fromAccount) return allAvailableAccounts.filter(acc => acc.value !== fromAccountValue);

        // Filter based on transfer rules
        return allAvailableAccounts.filter(acc => {
            // Never allow same account
            if (acc.value === fromAccountValue) return false;

            // If from account is branch cash/petty cash
            if (fromAccount.value.startsWith('cashaccount-') || 
                fromAccount.value.startsWith('pettycashaccount-')) {
                // Only allow transfers to:
                // - Central Cash
                // - Bank Accounts
                // - MFS Accounts
                // - Same branch's petty cash (if from main cash)
                return (
                    acc.value.startsWith('centralcash-') ||
                    acc.value.startsWith('bankaccount-') ||
                    acc.value.startsWith('mfsaccount-') ||
                    (fromAccount.value.startsWith('cashaccount-') && 
                     acc.value.startsWith('pettycashaccount-') &&
                     acc.details.name === fromAccount.details.name)
                );
            }

            // For other from accounts (central/bank/mfs), allow all except same account
            return true;
        });
    }, [allAvailableAccounts, fromAccountValue]);

    const isLoadingAccounts = isLoadingGlobal || isLoadingBranch;

    const onSubmit = async (data: AccountTransferFormValues) => {
        setIsSubmitting(true);
        const toastId = toast.loading("Submitting transfer...");
        try {
            const fromAccount = allAvailableAccounts.find(acc => acc.value === data.fromAccountValue);
            const toAccount = allAvailableAccounts.find(acc => acc.value === data.toAccountValue);
            const selectedBranch = branches.find(b => b.id.toString() === data.branchId);
            
            if (!fromAccount || !toAccount || !selectedBranch || !userData) { 
                throw new Error("Form data is invalid."); 
            }

            const payload: CreateAccountTransferPayload = {
                branch_name: selectedBranch.name,
                user: Number(userData.id),
                amount: data.amount,
                from_account: {
                    account_type: fromAccount.type,
                    account_name: fromAccount.details.name,
                    account_number: fromAccount.details.account_number,
                },
                to_account: {
                    account_type: toAccount.type,
                    account_name: toAccount.details.name,
                    account_number: toAccount.details.account_number,
                },
                notes: data.notes,
            };

            await createAccountTransfer(payload);
            toast.success("Transfer Successful", { 
                id: toastId, 
                description: `Transferred ${data.amount.toFixed(2)}.` 
            });
            form.reset({ 
                branchId: defaultBranchId || "", 
                amount: 0, 
                fromAccountValue: "", 
                toAccountValue: "", 
                notes: "" 
            });
            router.refresh();
        } catch (error: any) {
            toast.error("Transfer Failed", { 
                id: toastId, 
                description: error.message || "An error occurred." 
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Create Account Transfer</CardTitle>
                <CardDescription>
                    Move funds between your internal financial accounts.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                                control={form.control}
                                name="branchId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Initiating Branch</FormLabel>
                                        <Select
                                            onValueChange={field.onChange}
                                            value={field.value}
                                            defaultValue={field.value}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select a branch..." />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {branches.map((branch) => (
                                                    <SelectItem
                                                        key={branch.id}
                                                        value={branch.id.toString()}
                                                    >
                                                        {branch.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="amount"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Amount</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                placeholder="0.00"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                                control={form.control}
                                name="fromAccountValue"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>From Account</FormLabel>
                                        <Select
                                            onValueChange={field.onChange}
                                            value={field.value}
                                            disabled={!selectedBranchId || isLoadingAccounts}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    {isLoadingAccounts ? (
                                                        <div className="flex items-center">
                                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                            <span>Loading...</span>
                                                        </div>
                                                    ) : (
                                                        <SelectValue placeholder="Select source account..." />
                                                    )}
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {fromAccountOptions.map((account) => (
                                                    <SelectItem
                                                        key={account.value}
                                                        value={account.value}
                                                    >
                                                        {account.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="toAccountValue"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>To Account</FormLabel>
                                        <Select
                                            onValueChange={field.onChange}
                                            value={field.value}
                                            disabled={!selectedBranchId || isLoadingAccounts}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    {isLoadingAccounts ? (
                                                        <div className="flex items-center">
                                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                            <span>Loading...</span>
                                                        </div>
                                                    ) : (
                                                        <SelectValue placeholder="Select destination account..." />
                                                    )}
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {toAccountOptions.map((account) => (
                                                    <SelectItem
                                                        key={account.value}
                                                        value={account.value}
                                                    >
                                                        {account.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormField
                            control={form.control}
                            name="notes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Notes (Optional)</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Add any relevant notes for this transfer..."
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="flex justify-end">
                            <Button
                                type="submit"
                                disabled={isSubmitting || isLoadingAccounts}
                            >
                                {isSubmitting && (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                )}
                                Submit Transfer
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
}