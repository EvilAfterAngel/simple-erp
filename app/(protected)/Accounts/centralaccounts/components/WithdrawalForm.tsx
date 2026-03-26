// app/(protected)/Accounts/features/accounts/components/WithdrawalForm.tsx
"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Terminal } from "lucide-react";

// UI Components
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CentralCash } from "../../types/account-types";
import { createCentralCashWithdrawal, getAllCentralCashes } from "../../actions/account-actions";


// Fix: Use proper schema with correct types
const formSchema = z.object({
    central_cash: z.string().min(1, "Please select an account"),
    amount: z.number().min(0.01, "Amount must be greater than 0"),
    notes: z.string().optional(),
});

type FormSchemaType = z.infer<typeof formSchema>;

interface WithdrawalFormProps {
    onSuccess?: () => void;
}

export function WithdrawalForm({ onSuccess }: WithdrawalFormProps) {
    const [centralCashes, setCentralCashes] = useState<CentralCash[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const form = useForm<FormSchemaType>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            central_cash: "",
            amount: 0,
            notes: "",
        },
    });

    useEffect(() => {
        const loadCentralCashes = async () => {
            try {
                const accounts = await getAllCentralCashes();
                setCentralCashes(accounts);
            } catch (error) {
                toast.error("Failed to load central cash accounts");
            }
        };
        loadCentralCashes();
    }, []);

    const onSubmit = async (data: FormSchemaType) => {
        setIsSubmitting(true);
        setFormError(null);
        try {
            await createCentralCashWithdrawal({
                central_cash: parseInt(data.central_cash),
                amount: data.amount,
                notes: data.notes || undefined,
            });
            toast.success("Withdrawal recorded successfully!");
            form.reset();
            onSuccess?.();
        } catch (error: any) {
            const errorMsg = error.message || "Failed to record withdrawal";
            setFormError(errorMsg);
            toast.error(errorMsg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                {formError && (
                    <Alert variant="destructive">
                        <Terminal className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{formError}</AlertDescription>
                    </Alert>
                )}

                <FormField
                    control={form.control}
                    name="central_cash"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>From Account</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value} disabled={isSubmitting}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a central cash account" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {centralCashes.map((account) => (
                                        <SelectItem key={account.id} value={String(account.id)}>
                                            {account.name}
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
                                    placeholder="e.g., 1000.00"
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

                <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Notes (Optional)</FormLabel>
                            <FormControl>
                                <Textarea {...field} disabled={isSubmitting} placeholder="Add any relevant notes here..." />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save Withdrawal"}
                    </Button>
                </div>
            </form>
        </Form>
    );
}