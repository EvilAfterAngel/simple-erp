// components/forms/PettyCashExpenseFormDialog.tsx

'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { createPettyCashExpense, PettyCashExpensePayload } from '@/app/pos/branchexpense/actions/branchexpense';
import { toast } from 'sonner';

// Define the form schema (matches the payload required by the action)
const formSchema = z.object({
  name: z.string().min(3, { message: "Name must be at least 3 characters." }),
  amount: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, {
    message: "Amount must be a positive number.",
  }),
  // FIX: Use invalid_type_error instead of required_error for z.date()
  date: z.date({
    invalid_type_error: "A date is required.", 
  }),
  notes: z.string().nullable().optional(),
});

type ExpenseFormValues = z.infer<typeof formSchema>;

interface PettyCashExpenseFormDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  pettyCashAccountId: number;
  branchName: string;
  onSuccess: () => void;
}

export default function PettyCashExpenseFormDialog({
  isOpen,
  onOpenChange,
  pettyCashAccountId,
  branchName,
  onSuccess,
}: PettyCashExpenseFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      amount: '0.00',
      date: new Date(),
      notes: '',
    },
  });

  const onSubmit = async (values: ExpenseFormValues) => {
    setIsSubmitting(true);
    
    // Construct the payload for the API action
    const payload: PettyCashExpensePayload = {
      name: values.name,
      petty_cash_account: pettyCashAccountId, 
      notes: values.notes,
      date: format(values.date, 'yyyy-MM-dd'),
      amount: values.amount,
    };

    try {
      await createPettyCashExpense(payload);
      toast.success("Petty Cash Expense recorded successfully.");
      form.reset();
      onSuccess(); // Trigger parent component to re-fetch data
    } catch (error: any) {
      console.error("Expense creation error:", error);
      toast.error(`Failed to record expense: ${error.message || "An unknown error occurred."}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Expense for {branchName}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Expense Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Office Supplies, Staff Lunch" {...field} />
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
                  <FormLabel>Amount</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" {...field} />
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
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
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
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) => date > new Date() || date < new Date("2000-01-01")}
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
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Detailed description..." {...field} value={field.value || ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Recording...' : 'Record Expense'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}