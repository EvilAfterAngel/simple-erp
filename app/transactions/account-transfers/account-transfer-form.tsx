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
import { CreateAccountTransferPayload, ValidAccountType } from "./types/AllAccounts.types"; 

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface FormAccount {
    value: string;
    label: string;
    type: ValidAccountType;
    details: {
        name?: string;
        account_number?: string;
        branch_name?: string;
    };
}

const formSchema = z.object({
    branchId: z.string().min(1, "You must select an initiating branch."),
    amount: z.coerce.number().min(0.01, "Amount must be greater than 0."),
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

    // Fixed form initialization with proper types
    const form = useForm<AccountTransferFormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            branchId: defaultBranchId || "",
            amount: 0,
            fromAccountValue: "",
            toAccountValue: "",
            notes: "",
        },
        mode: "onChange",
    });

    const selectedBranchId = form.watch("branchId");
    const fromAccountValue = form.watch("fromAccountValue");
    const toAccountValue = form.watch("toAccountValue");

    // Fetch global accounts (Central Cash, Bank, MFS) - only once on mount
    React.useEffect(() => {
        const fetchGlobalAccounts = async () => {
            setIsLoadingGlobal(true);
            try {
                const [centralCash, bankAccounts, mfsAccounts] = await Promise.all([
                    getCentralCashes(),
                    getBankAccounts(),
                    getMFSAccounts(),
                ]);
                
                const allGlobal: FormAccount[] = [];
                
                // Central Cash accounts
                (centralCash || []).forEach(acc => allGlobal.push({ 
                    value: `centralcash-${acc.id}`, 
                    label: `Central Cash: ${acc.name} (${acc.location})`, 
                    type: 'Central Cash', 
                    details: { name: acc.name } 
                }));
                
                // Bank accounts
                (bankAccounts || []).forEach(acc => allGlobal.push({ 
                    value: `bankaccount-${acc.id}`, 
                    label: `Bank: ${acc.account_name} (${acc.account_number})`, 
                    type: 'Bank Transfer', 
                    details: { name: acc.account_name, account_number: acc.account_number } 
                }));
                
                // MFS accounts
                (mfsAccounts || []).forEach(acc => allGlobal.push({ 
                    value: `mfsaccount-${acc.id}`, 
                    label: `MFS: ${acc.provider_name} (${acc.account_number})`, 
                    type: 'Mobile Payment', 
                    details: { name: acc.provider_name, account_number: acc.account_number } 
                }));
                
                setGlobalAccounts(allGlobal);
            } catch (error) {
                console.error("Global Accounts Fetch Error:", error);
                toast.error("Failed to load global accounts.");
            } finally {
                setIsLoadingGlobal(false);
            }
        };
        fetchGlobalAccounts();
    }, []);

    // Fetch branch-specific accounts when branch changes
    React.useEffect(() => {
        if (!selectedBranchId) { 
            setBranchAccounts([]);
            form.resetField("fromAccountValue");
            form.resetField("toAccountValue");
            return; 
        }
        
        const fetchBranchAccounts = async () => {
            setIsLoadingBranch(true);
            try {
                const [cashAccounts, pettyCashAccounts] = await Promise.all([
                    getCashAccounts({ branch: selectedBranchId }),
                    getPettyCashAccounts({ branch: selectedBranchId }),
                ]);
                
                const selectedBranch = branches.find(b => b.id.toString() === selectedBranchId);
                const branchName = selectedBranch?.name || "Branch";
                
                const allBranch: FormAccount[] = [];
                
                // Cash accounts
                (cashAccounts || []).forEach(acc => allBranch.push({ 
                    value: `cashaccount-${acc.id}`, 
                    label: `Cash Drawer: ${branchName}`,
                    type: 'Cash', 
                    details: { name: branchName, branch_name: branchName }
                }));
                
                // Petty cash accounts
                (pettyCashAccounts || []).forEach(acc => allBranch.push({ 
                    value: `pettycashaccount-${acc.id}`, 
                    label: `Petty Cash: ${branchName}`, 
                    type: 'Petty Cash', 
                    details: { name: branchName, branch_name: branchName } 
                }));
                
                setBranchAccounts(allBranch);
            } catch (error) {
                console.error("Branch Accounts Fetch Error:", error);
                toast.error("Failed to load branch accounts.");
            } finally {
                setIsLoadingBranch(false);
            }
        };
        fetchBranchAccounts();
    }, [selectedBranchId, branches, form]);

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

        // Filter based on transfer rules from Django backend
        return allAvailableAccounts.filter(acc => {
            // Never allow same account
            if (acc.value === fromAccountValue) return false;

            const fromType = fromAccount.type;
            const toType = acc.type;

            // If from account is branch cash
            if (fromType === 'Cash') {
                // Branch cash can transfer to:
                // - Central Cash
                // - Bank Accounts
                // - MFS Accounts
                // - Same branch's petty cash
                return (
                    toType === 'Central Cash' ||
                    toType === 'Bank Transfer' ||
                    toType === 'Mobile Payment' ||
                    (toType === 'Petty Cash' && fromAccount.details.branch_name === acc.details.branch_name)
                );
            }

            // If from account is branch petty cash
            if (fromType === 'Petty Cash') {
                // Petty cash can only receive from same branch cash, not transfer out
                // (Adjust this based on your business rules)
                return (
                    toType === 'Central Cash' ||
                    toType === 'Bank Transfer' ||
                    toType === 'Mobile Payment'
                );
            }

            // If from account is central cash
            if (fromType === 'Central Cash') {
                // Central cash can transfer to branch accounts
                return toType === 'Cash' || toType === 'Petty Cash';
            }

            // If from account is bank or MFS
            if (fromType === 'Bank Transfer' || fromType === 'Mobile Payment') {
                // Can transfer to branch accounts
                return toType === 'Cash' || toType === 'Petty Cash';
            }

            return true;
        });
    }, [allAvailableAccounts, fromAccountValue]);

    const isLoadingAccounts = isLoadingGlobal || isLoadingBranch;

    const onSubmit = async (data: AccountTransferFormValues) => {
        setIsSubmitting(true);
        const toastId = toast.loading("Creating transfer...");
        
        try {
            const fromAccount = allAvailableAccounts.find(acc => acc.value === data.fromAccountValue);
            const toAccount = allAvailableAccounts.find(acc => acc.value === data.toAccountValue);
            const selectedBranch = branches.find(b => b.id.toString() === data.branchId);
            
            if (!fromAccount || !toAccount || !selectedBranch || !userData) { 
                throw new Error("Form data is invalid."); 
            }

            // Prepare payload according to API expectations with proper typing
            const payload: CreateAccountTransferPayload = {
                branch_name: selectedBranch.name,
                user: Number(userData.id),
                amount: data.amount,
                from_account: {
                    account_type: fromAccount.type,
                    ...(fromAccount.details.name && { account_name: fromAccount.details.name }),
                    ...(fromAccount.details.account_number && { account_number: fromAccount.details.account_number }),
                },
                to_account: {
                    account_type: toAccount.type,
                    ...(toAccount.details.name && { account_name: toAccount.details.name }),
                    ...(toAccount.details.account_number && { account_number: toAccount.details.account_number }),
                },
                notes: data.notes || undefined,
            };

            await createAccountTransfer(payload);
            
            toast.success("Transfer created successfully", { 
                id: toastId, 
                description: `Transferred $${data.amount.toFixed(2)} from ${fromAccount.label} to ${toAccount.label}.` 
            });
            
            // Reset form but keep the branch selection
            form.reset({ 
                branchId: data.branchId, 
                amount: 0, 
                fromAccountValue: "", 
                toAccountValue: "", 
                notes: "" 
            });
            
            router.refresh();
        } catch (error: any) {
            console.error("Transfer submission error:", error);
            toast.error("Transfer failed", { 
                id: toastId, 
                description: error.message || "An unexpected error occurred. Please try again." 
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
                                                min="0.01"
                                                placeholder="0.00"
                                                {...field}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    field.onChange(value === "" ? "" : parseFloat(value));
                                                }}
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
                                                            <span>Loading accounts...</span>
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
                                            disabled={!selectedBranchId || isLoadingAccounts || !fromAccountValue}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    {isLoadingAccounts ? (
                                                        <div className="flex items-center">
                                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                            <span>Loading accounts...</span>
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
                                            className="resize-none"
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
                                disabled={isSubmitting || isLoadingAccounts || !form.formState.isValid}
                                className="min-w-32"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Creating...
                                    </>
                                ) : (
                                    "Create Transfer"
                                )}
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
}