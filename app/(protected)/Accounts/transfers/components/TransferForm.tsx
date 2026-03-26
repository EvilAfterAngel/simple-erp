// app\(protected)\Accounts\transfers\components\TransferForm.tsx
"use client";

import * as React from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation"; // Import useSearchParams
import { toast } from "sonner";
import { Loader2, SendHorizontal } from "lucide-react";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

// Types
import { Branch } from "@/app/(protected)/Settings/branch/types/branchtypes";
import { CreateTransferPayload } from "../../types/account-types";


// Actions
import {
    getCentralCashes,
    getAllBankAccounts,
    getAllMFSAccounts,
    getCashAccounts,
    getPettyCashAccounts,
    getProjectAccounts,
    createAccountTransfer,
} from "../../actions/account-actions";
import { adaptBankAccount, adaptCashAccount, adaptCentralCash, adaptMFSAccount, adaptPettyCashAccount, buildAccountPayload, FormattedAccount } from "../../utils/adapters";

// Utils



const ACCOUNT_TYPES = [
    "Cash",
    "Petty Cash",
    "Central Cash",
    "Bank Transfer",
    "Card",
    "Cheque",
    "Mobile Payment",
    "Project Fund",
] as const;

type AccountType = typeof ACCOUNT_TYPES[number];

const formSchema = z.object({
    branchId: z.string().min(1, "You must select an initiating branch."),
    amount: z.number().min(0.01, "Amount must be greater than 0."),
    fromAccountType: z.string().min(1, "You must select a source account type."),
    fromAccountId: z.string().min(1, "You must select a specific source account."),
    toAccountType: z.string().min(1, "You must select a destination account type."),
    toAccountId: z.string().min(1, "You must select a specific destination account."),
    notes: z.string().optional(),
}).refine((data) => data.fromAccountId !== data.toAccountId, {
    message: "Source and destination accounts cannot be the same.",
    path: ["toAccountId"],
});

type FormSchemaType = z.infer<typeof formSchema>;

interface TransferFormProps {
    branches: Branch[];
    userData: {
        id: number;
        branch?: number | { id: number; name: string } | null;
    } | null;
}

export default function TransferForm({ branches, userData }: TransferFormProps) {
    const router = useRouter();
    const searchParams = useSearchParams(); // Initialize useSearchParams
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [allAccounts, setAllAccounts] = React.useState<FormattedAccount[]>([]);
    const [isLoadingAccounts, setIsLoadingAccounts] = React.useState(true);

    const getUserId = (): number => userData?.id || 0;

    const getDefaultBranchId = (): string => {
        if (!userData?.branch) return "";
        if (typeof userData.branch === "number") return userData.branch.toString();
        if (userData.branch && typeof userData.branch === "object") return userData.branch.id.toString();
        return "";
    };

    const form = useForm<FormSchemaType>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            branchId: getDefaultBranchId(),
            amount: 0,
            fromAccountType: "",
            fromAccountId: "",
            toAccountType: "",
            toAccountId: "",
            notes: "",
        },
    });

    const selectedBranchId = form.watch("branchId");
    const fromAccountType = form.watch("fromAccountType");
    const toAccountType = form.watch("toAccountType");

    // Fetch all accounts when branch changes
    React.useEffect(() => {
        const fetchAllAccounts = async () => {
            if (!selectedBranchId) {
                setAllAccounts([]);
                setIsLoadingAccounts(false);
                return;
            }

            setIsLoadingAccounts(true);
            try {
                const [centralCash, bankAccounts, mfsAccounts, cashAccounts, pettyCashAccounts, projectAccounts] = await Promise.allSettled([
                    getCentralCashes(),
                    getAllBankAccounts(),
                    getAllMFSAccounts(),
                    getCashAccounts({ branch: selectedBranchId }),
                    getPettyCashAccounts({ branch: selectedBranchId }),
                    getProjectAccounts(),
                ]);

                const fetchedAccounts: FormattedAccount[] = [];
                const selectedBranch = branches.find(b => b.id.toString() === selectedBranchId);
                const branchName = selectedBranch?.name || "Branch";

                // Helper to add accounts from response
                const addAccounts = <T,>(
                    result: PromiseSettledResult<T[] | { results: T[] }>,
                    transform: (item: T) => FormattedAccount | null
                ) => {
                    if (result.status === "fulfilled") {
                        const data = result.value;
                        const items = Array.isArray(data) ? data : (data as any).results;
                        if (Array.isArray(items)) {
                            items.forEach(item => {
                                const account = transform(item);
                                if (account) fetchedAccounts.push(account);
                            });
                        }
                    }
                };

                // Add Central Cash
                addAccounts(centralCash, (acc: any) => adaptCentralCash(acc));

                // Add Bank Accounts
                addAccounts(bankAccounts, (acc: any) => adaptBankAccount(acc));

                // Add MFS Accounts
                addAccounts(mfsAccounts, (acc: any) => adaptMFSAccount(acc));

                // Add Cash Accounts
                addAccounts(cashAccounts, (acc: any) => adaptCashAccount({ ...acc, branch_name: branchName }));

                // Add Petty Cash Accounts
                addAccounts(pettyCashAccounts, (acc: any) => adaptPettyCashAccount({ ...acc, branch_name: branchName }));

                // Add Project Accounts
                addAccounts(projectAccounts, (acc: any) => ({
                    value: `projectaccount-${acc.id}`,
                    label: acc.account_name,
                    type: "Project Fund",
                    details: { name: acc.account_name },
                }));

                // Remove duplicates
                setAllAccounts(
                    fetchedAccounts.filter((acc, index, self) => index === self.findIndex(a => a.value === acc.value))
                );
            } catch (error) {
                toast.error("Failed to load accounts.");
            } finally {
                setIsLoadingAccounts(false);
            }
        };

        fetchAllAccounts();
    }, [selectedBranchId, branches]);

    // Reset account selections when account type changes
    React.useEffect(() => {
        form.setValue("fromAccountId", "");
    }, [fromAccountType, form]);

    React.useEffect(() => {
        form.setValue("toAccountId", "");
    }, [toAccountType, form]);

    // NEW FUNCTIONALITY: Prefill from URL params (This block is already present and correct)
    React.useEffect(() => {
        const branchIdParam = searchParams.get('branch_id');
        const fromTypeParam = searchParams.get('from_type');
        const fromNameParam = searchParams.get('from_name');
        const amountParam = searchParams.get('amount');

        // Prefill branchId if present and not already selected
        if (branchIdParam && !form.getValues("branchId") && branches.some(b => b.id.toString() === branchIdParam)) {
            form.setValue("branchId", branchIdParam);
        }

        // Prefill fromAccountType and fromAccountId
        // Only attempt to set account details if accounts are loaded and available
        if (fromTypeParam && !isLoadingAccounts && allAccounts.length > 0) {
            // Check if the fromAccountType is one of the valid types before setting
            if (ACCOUNT_TYPES.includes(fromTypeParam as AccountType)) {
                form.setValue("fromAccountType", fromTypeParam);

                if (fromNameParam) {
                    const matchedAccount = allAccounts.find(acc =>
                        acc.type === fromTypeParam &&
                        acc.label.toLowerCase().includes(fromNameParam.toLowerCase())
                    );
                    if (matchedAccount) {
                        form.setValue("fromAccountId", matchedAccount.value);
                    }
                }
            }
        }

        // Prefill amount
        if (amountParam) {
            const parsedAmount = parseFloat(amountParam);
            if (!isNaN(parsedAmount) && parsedAmount > 0) {
                form.setValue("amount", parsedAmount);
            }
        }
    }, [searchParams, isLoadingAccounts, allAccounts, branches, form, form.setValue]); // Dependencies are correct

    // Filter accounts by type
    const fromSpecificAccountOptions = React.useMemo(
        () => allAccounts.filter(acc => acc.type === fromAccountType),
        [allAccounts, fromAccountType]
    );

    const toSpecificAccountOptions = React.useMemo(
        () => allAccounts.filter(acc => acc.type === toAccountType),
        [allAccounts, toAccountType]
    );

    const onSubmit = async (data: FormSchemaType) => {
        setIsSubmitting(true);
        const toastId = toast.loading("Creating transfer...");

        try {
            const fromAccount = allAccounts.find(acc => acc.value === data.fromAccountId);
            const toAccount = allAccounts.find(acc => acc.value === data.toAccountId);
            const selectedBranch = branches.find(b => b.id.toString() === data.branchId);

            if (!fromAccount || !toAccount || !selectedBranch) {
                throw new Error("Invalid selections.");
            }

            const payload: CreateTransferPayload = {
                branch_name: selectedBranch.name,
                user: getUserId(),
                amount: data.amount,
                from_account: buildAccountPayload(fromAccount),
                to_account: buildAccountPayload(toAccount),
                notes: data.notes || undefined,
            };

            await createAccountTransfer(payload);
            toast.success("Transfer created successfully", { id: toastId });
            form.reset({
                ...form.getValues(), // Keep non-transfer specific values like branchId if needed
                amount: 0,
                fromAccountId: "",
                toAccountId: "",
                notes: "", // Clear notes after successful submission
            });
            router.refresh();
        } catch (error: any) {
            toast.error(error.message || "Transfer failed", { id: toastId });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                        control={form.control}
                        name="branchId"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Initiating Branch</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} disabled={isSubmitting}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select branch..." />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {branches.map((b) => (
                                            <SelectItem key={b.id} value={b.id.toString()}>
                                                {b.name}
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
                                <FormLabel>Amount *</FormLabel>
                                <FormControl>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        placeholder="0.00"
                                        {...field}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            field.onChange(value === "" ? 0 : parseFloat(value));
                                        }}
                                        value={field.value || ""}
                                        disabled={isSubmitting}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* From Account Section */}
                    <div className="p-4 border rounded-md space-y-4">
                        <h3 className="font-medium">From Account</h3>
                        <FormField
                            control={form.control}
                            name="fromAccountType"
                            render={({ field }) => (
                                <FormItem>
                                    <Select onValueChange={field.onChange} value={field.value} disabled={isLoadingAccounts || isSubmitting}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select account type..." />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {ACCOUNT_TYPES.map((type) => (
                                                <SelectItem key={type} value={type}>
                                                    {type}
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
                            name="fromAccountId"
                            render={({ field }) => (
                                <FormItem>
                                    <Select
                                        onValueChange={field.onChange}
                                        value={field.value}
                                        disabled={fromSpecificAccountOptions.length === 0 || isSubmitting || !selectedBranchId}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select specific account..." />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {fromSpecificAccountOptions.map((acc) => (
                                                <SelectItem key={acc.value} value={acc.value}>
                                                    {acc.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    {/* To Account Section */}
                    <div className="p-4 border rounded-md space-y-4">
                        <h3 className="font-medium">To Account</h3>
                        <FormField
                            control={form.control}
                            name="toAccountType"
                            render={({ field }) => (
                                <FormItem>
                                    <Select onValueChange={field.onChange} value={field.value} disabled={isLoadingAccounts || isSubmitting}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select account type..." />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {ACCOUNT_TYPES.map((type) => (
                                                <SelectItem key={type} value={type}>
                                                    {type}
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
                            name="toAccountId"
                            render={({ field }) => (
                                <FormItem>
                                    <Select
                                        onValueChange={field.onChange}
                                        value={field.value}
                                        disabled={toSpecificAccountOptions.length === 0 || isSubmitting || !selectedBranchId}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select specific account..." />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {toSpecificAccountOptions.map((acc) => (
                                                <SelectItem key={acc.value} value={acc.value}>
                                                    {acc.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                </div>

                <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Notes</FormLabel>
                            <FormControl>
                                <Textarea {...field} disabled={isSubmitting} placeholder="Optional notes about this transfer..." />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="flex justify-end">
                    <Button type="submit" disabled={isSubmitting || isLoadingAccounts} size="lg">
                        {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <SendHorizontal className="mr-2 h-4 w-4" />}
                        Create Transfer
                    </Button>
                </div>
            </form>
        </Form>
    );
}