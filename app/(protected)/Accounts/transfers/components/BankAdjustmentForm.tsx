// app\(protected)\Accounts\transfers\components\BankAdjustmentForm.tsx
"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createBankAdjustment, getAllBankAccounts, getAllMFSAccounts } from "../../actions/account-actions";


const formSchema = z.object({
    account_type: z.enum(["bank", "mfs"]),
    account_id: z.string().min(1, "Account is required"),
    branch: z.string().min(1, "Branch is required"),
    adjustment_type: z.enum(["charge", "credit"]),
    amount: z.number().min(0.01, "Amount must be greater than 0"),
    notes: z.string().min(1, "Notes are required for adjustments"),
});

type FormSchemaType = z.infer<typeof formSchema>;

interface BankAdjustmentFormProps {
    branches: any[];
    onSuccess: () => void;
}

export default function BankAdjustmentForm({ branches, onSuccess }: BankAdjustmentFormProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [bankAccounts, setBankAccounts] = useState<any[]>([]);
    const [mfsAccounts, setMfsAccounts] = useState<any[]>([]);
    const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);

    const form = useForm<FormSchemaType>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            account_type: "bank",
            account_id: "",
            branch: "",
            adjustment_type: "charge",
            amount: 0,
            notes: "",
        },
    });

    const watchAccountType = form.watch("account_type");

    // Fetch accounts on mount
    useEffect(() => {
        const fetchAccounts = async () => {
            setIsLoadingAccounts(true);
            try {
                const [banks, mfs] = await Promise.all([getAllBankAccounts(), getAllMFSAccounts()]);
                setBankAccounts(banks);
                setMfsAccounts(mfs);
            } catch (error) {
                toast.error("Failed to load accounts");
            } finally {
                setIsLoadingAccounts(false);
            }
        };
        fetchAccounts();
    }, []);

    const onSubmit = async (data: FormSchemaType) => {
        setIsSubmitting(true);
        const toastId = toast.loading("Processing adjustment...");
        try {
            await createBankAdjustment({
                account_type: data.account_type,
                account_id: parseInt(data.account_id),
                branch: parseInt(data.branch),
                adjustment_type: data.adjustment_type,
                amount: data.amount,
                notes: data.notes,
            });
            toast.success("Adjustment recorded successfully", { id: toastId });
            form.reset({
                account_type: "bank",
                account_id: "",
                branch: "",
                adjustment_type: "charge",
                amount: 0,
                notes: "",
            });
            onSuccess();
        } catch (error: any) {
            toast.error(error.message || "Failed to record adjustment", { id: toastId });
        } finally {
            setIsSubmitting(false);
        }
    };

    const getAccountOptions = () => {
        if (watchAccountType === "bank") {
            return bankAccounts.map((acc) => ({
                value: acc.id.toString(),
                label: `${acc.account_name}${acc.account_number ? ` (${acc.account_number})` : ""}`,
            }));
        } else {
            return mfsAccounts.map((acc) => ({
                value: acc.id.toString(),
                label: `${acc.provider_name} - ${acc.account_number}`,
            }));
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Bank / MFS Adjustment</CardTitle>
                <CardDescription>Record bank charges, fees, or interest credits for reconciliation</CardDescription>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="account_type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Account Type *</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value} disabled={isSubmitting}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select account type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="bank">Bank Account</SelectItem>
                                                <SelectItem value="mfs">MFS Account</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="branch"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Branch *</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value} disabled={isSubmitting}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select branch" />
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
                        </div>

                        <FormField
                            control={form.control}
                            name="account_id"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Account *</FormLabel>
                                    <Select
                                        onValueChange={field.onChange}
                                        value={field.value}
                                        disabled={isLoadingAccounts || getAccountOptions().length === 0 || isSubmitting}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder={isLoadingAccounts ? "Loading accounts..." : "Select account"} />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {getAccountOptions().map((option) => (
                                                <SelectItem key={option.value} value={option.value}>
                                                    {option.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="adjustment_type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Adjustment Type *</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value} disabled={isSubmitting}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="charge">Charge (Subtract Fee)</SelectItem>
                                                <SelectItem value="credit">Credit (Add Interest/Refund)</SelectItem>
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
                                                    const value = e.target.value === "" ? 0 : parseFloat(e.target.value);
                                                    field.onChange(value);
                                                }}
                                                disabled={isSubmitting}
                                            />
                                        </FormControl>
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
                                    <FormLabel>Reason / Notes *</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            {...field}
                                            disabled={isSubmitting}
                                            placeholder="e.g., Monthly maintenance fee, Interest earned, etc."
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="flex justify-end">
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Record Adjustment"}
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
}