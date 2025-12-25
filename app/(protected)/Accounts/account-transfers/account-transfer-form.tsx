"use client";

import * as React from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast, Toaster } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { createAccountTransfer, getBankAccounts, getCashAccounts, getCentralCashes, getMFSAccounts, getPettyCashAccounts } from "./actions/AllAccounts";
import { CreateAccountTransferPayload, ValidAccountType } from "./types/AllAccounts.types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Branch } from "../../Settings/branch/types/branchtypes";
import { User } from "../../Settings/users/types/UserTypes";
import Link from "next/link";

interface FormAccount {
    value: string;
    label: string;
    type: ValidAccountType;
    details: {
        name?: string;
        number?: string;
        provider?: string;
        branchName?: string;
    };
}

const ACCOUNT_TYPES = [ "Cash", "Petty Cash", "Central Cash", "Bank Transfer", "Mobile Payment" ] as const;

interface AccountTransferFormData {
    branchId: string;
    amount: number;
    fromAccountType: string;
    fromAccountId: string;
    toAccountType: string;
    toAccountId: string;
    notes?: string;
}

const formSchema = z.object({
    branchId: z.string().min(1, "You must select an initiating branch."),
    amount: z.coerce.number().min(0.01, "Amount must be greater than 0."),
    fromAccountType: z.string().min(1, "You must select a source account type."),
    fromAccountId: z.string().min(1, "You must select a specific source account."),
    toAccountType: z.string().min(1, "You must select a destination account type."),
    toAccountId: z.string().min(1, "You must select a specific destination account."),
    notes: z.string().optional(),
}).refine((data: AccountTransferFormData) => data.fromAccountId !== data.toAccountId, {
    message: "Source and destination accounts cannot be the same.",
    path: ["toAccountId"],
});

interface AccountTransferFormProps {
    branches: Branch[];
    userData: {
        id: number;
        branch?: number | { id: number; name: string } | null;
    } | null;
}

export function AccountTransferForm({ branches, userData }: AccountTransferFormProps) {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [allAccounts, setAllAccounts] = React.useState<FormAccount[]>([]);
    const [isLoadingAccounts, setIsLoadingAccounts] = React.useState(true);

    // Add this debug log
    console.log("Branches prop received:", branches);
    console.log("UserData prop received:", userData);

    // Fix for the first error - safely extract user ID
    const getUserId = (): number => {
        if (!userData || !userData.id) return 0;
        return userData.id;
    };

    const defaultBranchId = userData?.branch ? 
        (typeof userData.branch === 'number' ? userData.branch.toString() : userData.branch.id.toString()) 
        : "";
    
    const form = useForm<AccountTransferFormData>({
        resolver: zodResolver(formSchema as any),
        defaultValues: {
            branchId: defaultBranchId || "",
            amount: 0,
            fromAccountType: "", 
            fromAccountId: "",
            toAccountType: "", 
            toAccountId: "",
            notes: "",
        },
        mode: "onChange",
    });

    const selectedBranchId = form.watch("branchId");
    const fromAccountType = form.watch("fromAccountType");
    const toAccountType = form.watch("toAccountType");

    React.useEffect(() => {
        const fetchAllAccounts = async () => {
            if (!selectedBranchId) {
                setAllAccounts([]);
                form.reset({ 
                    ...form.getValues(), 
                    fromAccountType: "", 
                    fromAccountId: "", 
                    toAccountType: "", 
                    toAccountId: "" 
                });
                return;
            }
            setIsLoadingAccounts(true);
            try {
                const [centralCash, bankAccounts, mfsAccounts, cashAccounts, pettyCashAccounts] = await Promise.all([
                    getCentralCashes(),
                    getBankAccounts(),
                    getMFSAccounts(),
                    getCashAccounts({ branch: selectedBranchId }),
                    getPettyCashAccounts({ branch: selectedBranchId }),
                ]);
                
                const fetchedAccounts: FormAccount[] = [];
                const selectedBranch = branches.find(b => b.id.toString() === selectedBranchId);
                const branchName = selectedBranch?.name || "Branch";

                (centralCash || []).forEach(acc => fetchedAccounts.push({ 
                    value: `centralcash-${acc.id}`, 
                    label: `${acc.name}`, 
                    type: 'Central Cash' as const, 
                    details: { name: acc.name } 
                }));
                
                (bankAccounts || []).forEach(acc => fetchedAccounts.push({ 
                    value: `bankaccount-${acc.id}`, 
                    label: `${acc.account_name} (${acc.account_number})`, 
                    type: 'Bank Transfer' as const, 
                    details: { name: acc.account_name, number: acc.account_number } 
                }));
                
                (mfsAccounts || []).forEach(acc => fetchedAccounts.push({ 
                    value: `mfsaccount-${acc.id}`, 
                    label: `${acc.provider_name} (${acc.account_number})`, 
                    type: 'Mobile Payment' as const, 
                    details: { provider: acc.provider_name, number: acc.account_number } 
                }));
                
                (cashAccounts || []).forEach(acc => fetchedAccounts.push({ 
                    value: `cashaccount-${acc.id}`, 
                    label: `Main Drawer`, 
                    type: 'Cash' as const, 
                    details: { branchName: branchName } 
                }));
                
                (pettyCashAccounts || []).forEach(acc => fetchedAccounts.push({ 
                    value: `pettycashaccount-${acc.id}`, 
                    label: `Petty Cash Fund`, 
                    type: 'Petty Cash' as const, 
                    details: { branchName: branchName } 
                }));
                
                setAllAccounts(fetchedAccounts);

            } catch (error) {
                console.error("Accounts Fetch Error:", error);
                toast.error("Failed to load accounts for the selected branch.");
            } finally {
                setIsLoadingAccounts(false);
            }
        };
        fetchAllAccounts();
    }, [selectedBranchId, branches, form]);

    const fromSpecificAccountOptions = React.useMemo(() => {
        if (!fromAccountType) return [];
        return allAccounts.filter(acc => acc.type === fromAccountType);
    }, [allAccounts, fromAccountType]);

    const toSpecificAccountOptions = React.useMemo(() => {
        if (!toAccountType) return [];
        return allAccounts.filter(acc => acc.type === toAccountType);
    }, [allAccounts, toAccountType]);
    
    const buildAccountPayload = (account: FormAccount): any => {
        const { type, details } = account;
        
        switch (type) {
            case 'Mobile Payment':
                if (!details.provider || !details.number) {
                    throw new Error("Mobile Payment accounts require both provider name and account number");
                }
                return {
                    account_type: 'Mobile Payment' as const,
                    account_number: details.number,
                    provider_name: details.provider
                };
            case 'Bank Transfer':
                if (!details.name) {
                    throw new Error("Bank Transfer accounts require an account name");
                }
                return {
                    account_type: 'Bank Transfer' as const,
                    account_name: details.name,
                    ...(details.number && { account_number: details.number })
                };
            case 'Central Cash':
                if (!details.name) {
                    throw new Error("Central Cash accounts require an account name");
                }
                return {
                    account_type: 'Central Cash' as const,
                    account_name: details.name
                };
          case 'Cash':
                return {
                    account_type: 'Cash' as const
                };
            case 'Petty Cash':
                return {
                    account_type: 'Petty Cash' as const
                };
            default:
                const exhaustiveCheck: never = type;
                throw new Error(`Unhandled account type: ${exhaustiveCheck}`);
        }
    };

    const onSubmit = async (data: AccountTransferFormData) => {
        setIsSubmitting(true);
        const toastId = toast.loading("Creating transfer...");
        
        try {
            const fromAccount = allAccounts.find(acc => acc.value === data.fromAccountId);
            const toAccount = allAccounts.find(acc => acc.value === data.toAccountId);
            const selectedBranch = branches.find(b => b.id.toString() === data.branchId);
            
            if (!fromAccount || !toAccount || !selectedBranch) { 
                throw new Error("Form data is invalid. Please check your selections."); 
            }

            const fromAccountPayload = buildAccountPayload(fromAccount);
            const toAccountPayload = buildAccountPayload(toAccount);
            const userId = getUserId();
            
            if (userId === 0) {
                throw new Error("User information is not available. Please log in again.");
            }

            const payload: CreateAccountTransferPayload = {
                branch_name: selectedBranch.name,
                user: userId,
                amount: data.amount,
                from_account: fromAccountPayload,
                to_account: toAccountPayload,
                notes: data.notes || undefined,
            };
            
            console.log("SENDING PAYLOAD TO BACKEND:", JSON.stringify(payload, null, 2));
            
            await createAccountTransfer(payload);
            
            toast.success("Transfer created successfully", { id: toastId });
            
            form.reset({ 
                branchId: data.branchId, 
                amount: 0, 
                fromAccountType: "", 
                fromAccountId: "", 
                toAccountType: "", 
                toAccountId: "", 
                notes: "" 
            });
            router.refresh();

        } catch (error: any) {
            console.error("Transfer submission error:", error);
            const backendErrors = error.response?.data;
            let errorMessage = "An unexpected error occurred. Please try again.";
            if (backendErrors) {
                errorMessage = Object.entries(backendErrors)
                    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                    .join('; ');
            } else if (error.message) {
                errorMessage = error.message;
            }
            toast.error("Transfer failed", { id: toastId, description: errorMessage });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    return (
        <div className="w-full max-w-4xl mx-auto mt-8 space-y-6">
            <Toaster />

            <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" asChild className="mb-4">
                    {/* NOTE: This implementation uses a static Link to navigate back to /Sale */}
                    <Link href="/Accounts">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                    </Link>
                </Button>
            </div>
        <Card>
            <CardHeader>
                <CardTitle>Create Account Transfer</CardTitle>
                <CardDescription>Move funds between your internal financial accounts.</CardDescription>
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
                                            onValueChange={(value) => { 
                                                field.onChange(value); 
                                                form.resetField("fromAccountType"); 
                                                form.resetField("fromAccountId"); 
                                                form.resetField("toAccountType"); 
                                                form.resetField("toAccountId"); 
                                            }} 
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
                                                      <SelectItem key={branch.id} value={branch.id.toString()}>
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
                                                    const value = parseFloat(e.target.value);
                                                    field.onChange(isNaN(value) ? 0 : value);
                                                }}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem> 
                                )} 
                            />
                        </div>
                        
                        <div className="p-4 border rounded-md space-y-4">
                            <h3 className="font-medium">From Account</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <FormField 
                                    control={form.control} 
                                    name="fromAccountType" 
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Account Type</FormLabel>
                                            <Select 
                                                onValueChange={(value) => { 
                                                    field.onChange(value); 
                                                    form.resetField("fromAccountId"); 
                                                }} 
                                                value={field.value} 
                                                disabled={!selectedBranchId || isLoadingAccounts}
                                            >
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select type..." />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {ACCOUNT_TYPES.map(type => (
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
                                {fromAccountType && (
                                    <FormField 
                                        control={form.control} 
                                        name="fromAccountId" 
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Specific Account</FormLabel>
                                                <Select 
                                                    onValueChange={field.onChange} 
                                                    value={field.value} 
                                                    disabled={fromSpecificAccountOptions.length === 0}
                                                >
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select account..." />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {fromSpecificAccountOptions.map(acc => (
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
                                )}
                            </div>
                        </div>

                        <div className="p-4 border rounded-md space-y-4">
                            <h3 className="font-medium">To Account</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <FormField 
                                    control={form.control} 
                                    name="toAccountType" 
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Account Type</FormLabel>
                                            <Select 
                                                onValueChange={(value) => { 
                                                    field.onChange(value); 
                                                    form.resetField("toAccountId"); 
                                                }} 
                                                value={field.value} 
                                                disabled={!selectedBranchId || isLoadingAccounts}
                                            >
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select type..." />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {ACCOUNT_TYPES.map(type => (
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
                                {toAccountType && (
                                    <FormField 
                                        control={form.control} 
                                        name="toAccountId" 
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Specific Account</FormLabel>
                                                <Select 
                                                    onValueChange={field.onChange} 
                                                    value={field.value} 
                                                    disabled={toSpecificAccountOptions.length === 0}
                                                >
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select account..." />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {toSpecificAccountOptions.map(acc => (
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
                                )}
                            </div>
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
    </div>
    );
}