// Projects/features/transfers/components/TransferForm.tsx
"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, SendHorizontal } from "lucide-react";

// UI Components
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

// Types
import { Project } from "../../../types/project-types";

interface CentralCash {
    id: number;
    name: string;
    balance: string;
    location?: string;
}

interface TransferFormProps {
    projects: Project[];
    fundingSources: CentralCash[];
    userData: any;
}

const ACCOUNT_TYPES = [
    "Project Fund",
    "Central Cash",
] as const;

type AccountType = typeof ACCOUNT_TYPES[number];

interface FormattedAccount {
    value: string;
    label: string;
    type: string;
    details: {
        id: number;
        name?: string;
        balance?: string;
    };
}

const formSchema = z.object({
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

export function TransferForm({ projects, fundingSources, userData }: TransferFormProps) {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [allAccounts, setAllAccounts] = useState<FormattedAccount[]>([]);
    const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);

    const form = useForm<FormSchemaType>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            amount: 0,
            fromAccountType: "",
            fromAccountId: "",
            toAccountType: "",
            toAccountId: "",
            notes: "",
        },
    });

    const fromAccountType = form.watch("fromAccountType");
    const toAccountType = form.watch("toAccountType");

    // Build available accounts
    useEffect(() => {
        const buildAccounts = () => {
            const accounts: FormattedAccount[] = [];

            // Add Project Accounts
            projects.forEach((project) => {
                if (project.account && project.status === "APPROVED" && project.is_active) {
                    accounts.push({
                        value: `project-${project.id}`,
                        label: `${project.name} (Balance: ${project.account.balance})`,
                        type: "Project Fund",
                        details: {
                            id: project.id,
                            name: project.name,
                            balance: project.account.balance,
                        },
                    });
                }
            });

            // Add Central Cash Accounts
            fundingSources.forEach((source) => {
                accounts.push({
                    value: `centralcash-${source.id}`,
                    label: `${source.name} (Balance: ${source.balance})`,
                    type: "Central Cash",
                    details: {
                        id: source.id,
                        name: source.name,
                        balance: source.balance,
                    },
                });
            });

            setAllAccounts(accounts);
            setIsLoadingAccounts(false);
        };

        buildAccounts();
    }, [projects, fundingSources]);

    // Reset account selections when account type changes
    useEffect(() => {
        form.setValue("fromAccountId", "");
    }, [fromAccountType, form]);

    useEffect(() => {
        form.setValue("toAccountId", "");
    }, [toAccountType, form]);

    // Filter accounts by type
    const fromSpecificAccountOptions = allAccounts.filter(acc => acc.type === fromAccountType);
    const toSpecificAccountOptions = allAccounts.filter(acc => acc.type === toAccountType);

    const onSubmit = async (data: FormSchemaType) => {
        setIsSubmitting(true);
        const toastId = toast.loading("Creating transfer...");

        try {
            const fromAccount = allAccounts.find(acc => acc.value === data.fromAccountId);
            const toAccount = allAccounts.find(acc => acc.value === data.toAccountId);

            if (!fromAccount || !toAccount) {
                throw new Error("Invalid account selection.");
            }

            // Build transfer payload
            const payload = {
                branch_name: userData?.branch?.name || "Main Branch",
                user: userData?.id || 1,
                amount: data.amount,
                from_account: {
                    account_type: fromAccount.type,
                    ...(fromAccount.type === "Project Fund" && {
                        account_name: fromAccount.details.name,
                        project_id: fromAccount.details.id,
                    }),
                    ...(fromAccount.type === "Central Cash" && {
                        account_name: fromAccount.details.name,
                    }),
                },
                to_account: {
                    account_type: toAccount.type,
                    ...(toAccount.type === "Project Fund" && {
                        account_name: toAccount.details.name,
                        project_id: toAccount.details.id,
                    }),
                    ...(toAccount.type === "Central Cash" && {
                        account_name: toAccount.details.name,
                    }),
                },
                notes: data.notes || undefined,
            };

            // API call would go here
            // await createAccountTransfer(payload);

            toast.success("Transfer created successfully", { id: toastId });
            form.reset({
                amount: 0,
                fromAccountType: "",
                fromAccountId: "",
                toAccountType: "",
                toAccountId: "",
                notes: "",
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
                <FormField
                    control={form.control}
                    name="amount"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Amount *</FormLabel>
                            <FormControl>
                                <div className="relative">
                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">৳</span>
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
                                        className="pl-7"
                                    />
                                </div>
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* From Account Section */}
                    <Card className="border rounded-md">
                        <CardContent className="p-4 space-y-4">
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
                                            disabled={fromSpecificAccountOptions.length === 0 || isSubmitting}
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
                        </CardContent>
                    </Card>

                    {/* To Account Section */}
                    <Card className="border rounded-md">
                        <CardContent className="p-4 space-y-4">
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
                                            disabled={toSpecificAccountOptions.length === 0 || isSubmitting}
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
                        </CardContent>
                    </Card>
                </div>

                <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Notes</FormLabel>
                            <FormControl>
                                <Textarea
                                    {...field}
                                    disabled={isSubmitting}
                                    placeholder="Optional notes about this transfer..."
                                    className="resize-none"
                                />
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