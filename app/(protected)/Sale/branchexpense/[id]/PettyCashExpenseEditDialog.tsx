// app\(protected)\Sale\branchexpense\[id]\PettyCashExpenseEditDialog.tsx
'use client';

import { useState, useEffect } from 'react'; // Add useEffect
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { updatePettyCashExpense } from '../actions/branchexpense';
import { PettyCashExpense } from '../types/branchexpenseTypes';
import { toast } from 'sonner';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

const expenseSchema = z.object({
    name: z.string().min(1, 'Expense name is required'),
    amount: z.string().min(1, 'Amount is required'),
    date: z.string(),
    notes: z.string().nullable().optional(),
});

type ExpenseFormValues = z.infer<typeof expenseSchema>;

interface PettyCashExpenseEditDialogProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    expense: PettyCashExpense | null; // Allow null
    branchName: string;
    onSuccess?: () => void;
}

export default function PettyCashExpenseEditDialog({
    isOpen,
    onOpenChange,
    expense,
    branchName,
    onSuccess,
}: PettyCashExpenseEditDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<ExpenseFormValues>({
        resolver: zodResolver(expenseSchema),
        defaultValues: {
            name: '',
            amount: '',
            date: new Date().toISOString().split('T')[0],
            notes: '',
        },
    });

    // Reset form when expense changes or dialog opens
    useEffect(() => {
        if (expense && isOpen) {
            form.reset({
                name: expense.name,
                amount: expense.amount,
                date: expense.date,
                notes: expense.notes || '',
            });
        }
    }, [expense, isOpen, form]);

    // Don't render if no expense is provided
    if (!expense) {
        return null;
    }

    const onSubmit = async (data: ExpenseFormValues) => {
        setIsSubmitting(true);
        try {
            await updatePettyCashExpense(expense.id, data);
            toast.success('Expense updated successfully');
            onSuccess?.();
            onOpenChange(false);
        } catch (error: any) {
            toast.error('Failed to update expense', {
                description: error?.message || 'Please try again',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>
                        Edit Expense - {branchName}
                    </DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Expense Name *</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., Office Supplies" {...field} />
                                    </FormControl>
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
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="date"
                            render={({ field }) => (
                                <FormItem className="flex flex-col">
                                    <FormLabel>Date</FormLabel>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <FormControl>
                                                <Button
                                                    variant="outline"
                                                    className={cn(
                                                        'w-full pl-3 text-left font-normal',
                                                        !field.value && 'text-muted-foreground'
                                                    )}
                                                >
                                                    {field.value ? (
                                                        format(new Date(field.value), 'PPP')
                                                    ) : (
                                                        <span>Pick a date</span>
                                                    )}
                                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                </Button>
                                            </FormControl>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="start">
                                            <Calendar
                                                mode="single"
                                                selected={field.value ? new Date(field.value) : undefined}
                                                onSelect={(date) =>
                                                    field.onChange(date?.toISOString().split('T')[0])
                                                }
                                                disabled={(date) =>
                                                    date > new Date() || date < new Date('1900-01-01')
                                                }
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="notes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Notes</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Additional details..."
                                            className="resize-none"
                                            {...field}
                                            value={field.value || ''}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Updating...
                                    </>
                                ) : (
                                    'Update Expense'
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}