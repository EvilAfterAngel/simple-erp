"use client";

import * as React from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast, Toaster } from "sonner";
import { ArrowLeft, Loader2, History } from "lucide-react";
import { createAccountTransfer, getBankAccounts, getCashAccounts, getCentralCashes, getMFSAccounts, getPettyCashAccounts, getProjectAccounts } from "./actions/AllAccounts";
import { CreateAccountTransferPayload, ValidAccountType } from "./types/AllAccounts.types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Branch } from "../../Settings/branch/types/branchtypes";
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

const ACCOUNT_TYPES = ["Cash", "Petty Cash", "Central Cash", "Bank Transfer", "Mobile Payment", "Project Fund"] as const;
type AccountType = typeof ACCOUNT_TYPES[number];

// Better type safety for form data
interface AccountTransferFormData {
    branchId: string;
    amount: number;
    fromAccountType: AccountType | "";
    fromAccountId: string;
    toAccountType: AccountType | "";
    toAccountId: string;
    notes?: string;
}

// Create a schema that matches the interface exactly
const formSchema = z.object({
    branchId: z.string().min(1, "You must select an initiating branch."),
    amount: z.number().min(0.01, "Amount must be greater than 0."),
    fromAccountType: z.string().min(1, "You must select a source account type."),
    fromAccountId: z.string().min(1, "You must select a specific source account."),
    toAccountType: z.string().min(1, "You must select a destination account type."),
    toAccountId: z.string().min(1, "You must select a specific destination account."),
    notes: z.string().optional(),
}).refine((data) => {
    // Validate that fromAccountType is a valid account type
    return ACCOUNT_TYPES.includes(data.fromAccountType as AccountType);
}, {
    message: "Invalid source account type selected.",
    path: ["fromAccountType"],
}).refine((data) => {
    // Validate that toAccountType is a valid account type
    return ACCOUNT_TYPES.includes(data.toAccountType as AccountType);
}, {
    message: "Invalid destination account type selected.",
    path: ["toAccountType"],
}).refine((data) => data.fromAccountId !== data.toAccountId, {
    message: "Source and destination accounts cannot be the same.",
    path: ["toAccountId"],
});

// Infer the type from the schema to ensure consistency
type FormSchemaType = z.infer<typeof formSchema>;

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

    // Safe user ID extraction with better error handling
    const getUserId = (): number => {
        if (!userData?.id) {
            console.warn("User ID not available");
            return 0;
        }
        return userData.id;
    };

    // Safe branch ID extraction
    const getDefaultBranchId = (): string => {
        if (!userData?.branch) return "";
        
        if (typeof userData.branch === 'number') {
            return userData.branch.toString();
        }
        
        if (userData.branch && typeof userData.branch === 'object') {
            return userData.branch.id.toString();
        }
        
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
        mode: "onChange",
    });

    const selectedBranchId = form.watch("branchId");
    const fromAccountType = form.watch("fromAccountType");
    const toAccountType = form.watch("toAccountType");

    // Reset account selections when branch changes
    React.useEffect(() => {
        if (selectedBranchId) {
            form.setValue("fromAccountType", "");
            form.setValue("fromAccountId", "");
            form.setValue("toAccountType", "");
            form.setValue("toAccountId", "");
        }
    }, [selectedBranchId, form]);

    React.useEffect(() => {
        const fetchAllAccounts = async () => {
            if (!selectedBranchId) {
                setAllAccounts([]);
                return;
            }
            
            setIsLoadingAccounts(true);
            const toastId = toast.loading("Loading accounts...");

            try {
                // Fetch all account types in parallel
                const [centralCash, bankAccounts, mfsAccounts, cashAccounts, pettyCashAccounts, projectAccounts] = await Promise.allSettled([
                    getCentralCashes(),
                    getBankAccounts(),
                    getMFSAccounts(),
                    getCashAccounts({ branch: selectedBranchId }),
                    getPettyCashAccounts({ branch: selectedBranchId }),
                    getProjectAccounts(),
                ]);

                const fetchedAccounts: FormAccount[] = [];
                const selectedBranch = branches.find(b => b.id.toString() === selectedBranchId);
                const branchName = selectedBranch?.name || "Branch";

                // Helper function to safely add accounts
                const addAccounts = <T,>(
                    result: PromiseSettledResult<T[]>,
                    transform: (item: T) => FormAccount | null
                ) => {
                    if (result.status === 'fulfilled' && Array.isArray(result.value)) {
                        result.value.forEach(item => {
                            const account = transform(item);
                            if (account) fetchedAccounts.push(account);
                        });
                    }
                };

                // Central Cash
                addAccounts(centralCash, (acc: any) => {
                    if (!acc?.id || !acc?.name) return null;
                    return {
                        value: `centralcash-${acc.id}`,
                        label: `${acc.name}`,
                        type: 'Central Cash' as const,
                        details: { name: acc.name }
                    };
                });

                // Bank Accounts
                addAccounts(bankAccounts, (acc: any) => {
                    if (!acc?.id || !acc?.account_name) return null;
                    return {
                        value: `bankaccount-${acc.id}`,
                        label: `${acc.account_name}${acc.account_number ? ` (${acc.account_number})` : ''}`,
                        type: 'Bank Transfer' as const,
                        details: { 
                            name: acc.account_name, 
                            number: acc.account_number 
                        }
                    };
                });

                // MFS Accounts
                addAccounts(mfsAccounts, (acc: any) => {
                    if (!acc?.id || !acc?.provider_name || !acc?.account_number) return null;
                    return {
                        value: `mfsaccount-${acc.id}`,
                        label: `${acc.provider_name} (${acc.account_number})`,
                        type: 'Mobile Payment' as const,
                        details: { 
                            provider: acc.provider_name, 
                            number: acc.account_number 
                        }
                    };
                });

                // Cash Accounts
                addAccounts(cashAccounts, (acc: any) => {
                    if (!acc?.id) return null;
                    return {
                        value: `cashaccount-${acc.id}`,
                        label: `Main Drawer - ${branchName}`,
                        type: 'Cash' as const,
                        details: { branchName }
                    };
                });

                // Petty Cash Accounts
                addAccounts(pettyCashAccounts, (acc: any) => {
                    if (!acc?.id) return null;
                    return {
                        value: `pettycashaccount-${acc.id}`,
                        label: `Petty Cash Fund - ${branchName}`,
                        type: 'Petty Cash' as const,
                        details: { branchName }
                    };
                });

                // Project Accounts
                addAccounts(projectAccounts, (acc: any) => {
                    if (!acc?.id || !acc?.account_name) {
                        console.warn("Project account with missing id or name found:", acc);
                        return null;
                    }
                    
                    return {
                        value: `projectaccount-${acc.id}`,
                        label: acc.account_name,
                        type: 'Project Fund' as const,
                        details: { name: acc.account_name }
                    };
                });

                // Remove duplicates based on value
                const uniqueAccounts = fetchedAccounts.filter((acc, index, self) =>
                    index === self.findIndex((a) => a.value === acc.value)
                );

                setAllAccounts(uniqueAccounts);
                toast.success("Accounts loaded successfully", { id: toastId });

            } catch (error) {
                console.error("Accounts Fetch Error:", error);
                toast.error("Failed to load accounts for the selected branch.", { id: toastId });
            } finally {
                setIsLoadingAccounts(false);
            }
        };

        fetchAllAccounts();
    }, [selectedBranchId, branches]);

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

        // Validate required fields based on account type
        switch (type) {
            case 'Mobile Payment':
                if (!details.provider || !details.number) {
                    throw new Error("Mobile Payment accounts require both provider name and account number");
                }
                return {
                    account_type: 'Mobile Payment',
                    account_number: details.number,
                    provider_name: details.provider
                };

            case 'Bank Transfer':
                if (!details.name) {
                    throw new Error("Bank Transfer accounts require an account name");
                }
                return {
                    account_type: 'Bank Transfer',
                    account_name: details.name,
                    ...(details.number && { account_number: details.number })
                };

            case 'Central Cash':
                if (!details.name) {
                    throw new Error("Central Cash accounts require an account name");
                }
                return {
                    account_type: 'Central Cash',
                    account_name: details.name
                };

            case 'Cash':
                return {
                    account_type: 'Cash'
                };

            case 'Petty Cash':
                return {
                    account_type: 'Petty Cash'
                };

            case 'Project Fund':
                if (!details.name) {
                    throw new Error("Project Fund accounts require an account name");
                }
                return {
                    account_type: 'Project Fund',
                    account_name: details.name
                };

            default:
                // TypeScript exhaustiveness check
                const _exhaustiveCheck: never = type;
                throw new Error(`Unhandled account type: ${type}`);
        }
    };

    const onSubmit = async (data: FormSchemaType) => {
        setIsSubmitting(true);
        const toastId = toast.loading("Creating transfer...");

        try {
            const fromAccount = allAccounts.find(acc => acc.value === data.fromAccountId);
            const toAccount = allAccounts.find(acc => acc.value === data.toAccountId);
            const selectedBranch = branches.find(b => b.id.toString() === data.branchId);

            if (!fromAccount || !toAccount || !selectedBranch) {
                throw new Error("Form data is invalid. Please check your selections.");
            }

            const userId = getUserId();
            if (userId === 0) {
                throw new Error("User information is not available. Please log in again.");
            }

            const fromAccountPayload = buildAccountPayload(fromAccount);
            const toAccountPayload = buildAccountPayload(toAccount);

            const payload: CreateAccountTransferPayload = {
                branch_name: selectedBranch.name,
                user: userId,
                amount: data.amount,
                from_account: fromAccountPayload,
                to_account: toAccountPayload,
                notes: data.notes || undefined,
            };

            await createAccountTransfer(payload);

            toast.success("Transfer created successfully", { id: toastId });

            // Reset form but keep the branch selected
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
            
            // Better error parsing
            let errorMessage = "An unexpected error occurred. Please try again.";
            
            if (error.response?.data) {
                const backendErrors = error.response.data;
                if (typeof backendErrors === 'string') {
                    errorMessage = backendErrors;
                } else if (typeof backendErrors === 'object') {
                    errorMessage = Object.entries(backendErrors)
                        .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                        .join('; ');
                }
            } else if (error.message) {
                errorMessage = error.message;
            }
            
            toast.error("Transfer failed", { 
                id: toastId, 
                description: errorMessage 
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    // Check if form can be submitted
    const canSubmit = !isSubmitting && 
                      !isLoadingAccounts && 
                      form.formState.isValid && 
                      selectedBranchId &&
                      fromAccountType &&
                      toAccountType;

    return (
        <div className="w-full max-w-7xl mx-auto">
            <Toaster richColors position="top-right" />

            <div className="flex items-center justify-between mb-4">
                <Button variant="outline" size="sm" asChild>
                    <Link href="/Accounts">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                    </Link>
                </Button>
            </div>

            <Card className="max-w-7xl mx-auto">
                <CardHeader className="pb-4">
                    <CardTitle className="text-2xl font-bold flex items-center gap-2">
                        <History className="h-6 w-6" />
                        <span>Create Account Transfer</span>
                    </CardTitle>
                    <CardDescription>
                        Move funds between your internal financial accounts.
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-6">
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
                                                disabled={isSubmitting}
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
                                                    value={field.value || ''}
                                                    onChange={(e) => {
                                                        const value = e.target.value === '' ? 0 : parseFloat(e.target.value);
                                                        field.onChange(isNaN(value) ? 0 : value);
                                                    }}
                                                    onBlur={field.onBlur}
                                                    name={field.name}
                                                    ref={field.ref}
                                                    disabled={isSubmitting}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            {/* From Account Section */}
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
                                                    onValueChange={field.onChange}
                                                    value={field.value}
                                                    disabled={!selectedBranchId || isLoadingAccounts || isSubmitting}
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
                                                        disabled={fromSpecificAccountOptions.length === 0 || isSubmitting}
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

                            {/* To Account Section */}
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
                                                    onValueChange={field.onChange}
                                                    value={field.value}
                                                    disabled={!selectedBranchId || isLoadingAccounts || isSubmitting}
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
                                                        disabled={toSpecificAccountOptions.length === 0 || isSubmitting}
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

                            {/* Notes Field */}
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
                                                value={field.value || ''}
                                                disabled={isSubmitting}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {/* Submit Button */}
                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={!canSubmit}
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