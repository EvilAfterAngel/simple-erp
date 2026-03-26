// app/(protected)/Sale/CustomerFollowUp/create/CustomerFollowUp.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeftIcon, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { createCustomerFollowUp } from '../actions/followupActions';
import { getAllCustomers } from '@/app/(protected)/Sale/customers/actions/customers';
import { Customer } from '@/app/(protected)/Sale/customers/types/CustomerTypes';
import { CreateCustomerFollowUpSchema, type CreateCustomerFollowUpPayload, MinimalInvoice } from '../types/types';
import { getInvoicesByCustomer } from '@/app/(protected)/Sale/invoice/actions/invoiceactions';
import { useWatch } from 'react-hook-form';
import { format } from 'date-fns';

// Define the form input type that matches the schema EXACTLY
type FormInput = {
  customer: number;
  invoice?: number | null | undefined;
  followup_date?: string | null | undefined;
  notes?: string | undefined;
  satisfaction_level?: 'N/A' | 'VERY_HAPPY' | 'HAPPY' | 'NEUTRAL' | 'UNHAPPY' | 'VERY_UNHAPPY' | undefined;
  request_recontact?: boolean | undefined;
  return_likelihood?: 'UNKNOWN' | 'HIGH' | 'MEDIUM' | 'LOW' | 'UNLIKELY' | undefined;
};

const CreateCustomerFollowUpPage = () => {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(false);
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [customerInvoices, setCustomerInvoices] = useState<MinimalInvoice[]>([]);
  const [isLoadingInvoices, setIsLoadingInvoices] = useState(false);

  // Initialize form with proper typing
  const form = useForm<FormInput>({
    resolver: zodResolver(CreateCustomerFollowUpSchema),
    defaultValues: {
      customer: undefined,
      invoice: undefined,
      followup_date: undefined,
      notes: '',
      satisfaction_level: 'N/A',
      request_recontact: false,
      return_likelihood: 'UNKNOWN',
    },
  });

  const selectedCustomerId = useWatch({ control: form.control, name: 'customer' });

  // Fetch customers on component mount
  useEffect(() => {
    const fetchCustomers = async () => {
      setIsLoadingCustomers(true);
      try {
        const fetchedCustomers = await getAllCustomers();
        setCustomers(fetchedCustomers);
        setFilteredCustomers(fetchedCustomers);
      } catch (error) {
        console.error('Failed to fetch customers:', error);
        toast.error('Failed to load customers', {
          description: 'Please try again later.',
        });
      } finally {
        setIsLoadingCustomers(false);
      }
    };

    fetchCustomers();
  }, []);

  // Filter customers based on search term
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredCustomers(customers);
      return;
    }

    const filtered = customers.filter(customer =>
      customer.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.phone_number1.includes(searchTerm) ||
      customer.id.toString().includes(searchTerm)
    );
    setFilteredCustomers(filtered);
  }, [searchTerm, customers]);

  // Fetch invoices when selected customer changes
  useEffect(() => {
    const fetchInvoices = async (customerId: number) => {
      setIsLoadingInvoices(true);
      try {
        const fetchedInvoices = await getInvoicesByCustomer(customerId);
        setCustomerInvoices(fetchedInvoices);
      } catch (error) {
        console.error('Failed to fetch invoices:', error);
        toast.error('Failed to load invoices', {
          description: 'Please try again later.',
        });
        setCustomerInvoices([]);
      } finally {
        setIsLoadingInvoices(false);
      }
    };

    if (selectedCustomerId) {
      fetchInvoices(selectedCustomerId);
    } else {
      setCustomerInvoices([]);
      form.setValue('invoice', undefined);
    }
  }, [selectedCustomerId, form]);

  const onSubmit = async (data: FormInput) => {
    // Validate required field manually
    if (!data.customer) {
      toast.error('Please select a customer');
      return;
    }

    setIsSubmitting(true);
    try {
      // Prepare payload - exactly matching the schema
      const payload: CreateCustomerFollowUpPayload = {
        customer: data.customer,
        invoice: data.invoice ?? null,
        followup_date: data.followup_date,
        notes: data.notes || '',
        satisfaction_level: data.satisfaction_level ?? 'N/A',
        request_recontact: data.request_recontact ?? false,
        return_likelihood: data.return_likelihood ?? 'UNKNOWN',
      };

      await createCustomerFollowUp(payload);
      toast.success('Customer follow-up created successfully!');
      router.push('/Sale/CustomerFollowUp');
    } catch (error: any) {
      console.error('Failed to create follow-up:', error);
      toast.error('Failed to create follow-up', {
        description: error.message || 'Please check your input and try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  // Get tomorrow's date for min attribute
  const tomorrow = format(new Date(Date.now() + 86400000), 'yyyy-MM-dd');

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={handleCancel}
          className="mb-4"
        >
          <ArrowLeftIcon className="mr-2 h-4 w-4" />
          Back to Follow-Ups
        </Button>
        <h1 className="text-3xl font-bold">Create New Customer Follow-Up</h1>
        <p className="text-muted-foreground mt-2">
          Schedule a new follow-up with a customer
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Customer Selection with Search */}
          <FormField
            control={form.control}
            name="customer"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Customer *</FormLabel>
                <div className="space-y-2">
                  {/* Search Input for Filtering */}
                  <Input
                    placeholder="Search customers by name, phone, or ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    disabled={isLoadingCustomers}
                    className="mb-2"
                  />

                  {/* Customer Selection Dropdown */}
                  {isLoadingCustomers ? (
                    <div className="flex items-center justify-center p-4 border rounded-md">
                      <Loader2 className="h-5 w-5 animate-spin mr-2" />
                      <span className="text-sm text-muted-foreground">Loading customers...</span>
                    </div>
                  ) : filteredCustomers.length === 0 ? (
                    <div className="p-4 text-center border rounded-md text-muted-foreground">
                      {searchTerm ? 'No customers found matching your search.' : 'No customers available.'}
                    </div>
                  ) : (
                    <Select
                      onValueChange={(value) => field.onChange(Number(value))}
                      value={field.value?.toString() || ""}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a customer" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="max-h-[300px]">
                        {filteredCustomers.map((customer) => (
                          <SelectItem
                            key={customer.id}
                            value={customer.id.toString()}
                          >
                            <div className="flex flex-col">
                              <span className="font-medium">{customer.customer_name}</span>
                              <span className="text-xs text-muted-foreground">
                                {customer.phone_number1} • Balance: {customer.total_due}
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <FormDescription>
                  Select the customer for this follow-up
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Invoice ID (Optional) */}
          <FormField
            control={form.control}
            name="invoice"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Invoice (Optional)</FormLabel>
                <Select
                  onValueChange={(value) => {
                    field.onChange(value === "none" ? null : Number(value));
                  }}
                  value={field.value?.toString() || "none"}
                  disabled={!selectedCustomerId || isLoadingInvoices}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={
                        !selectedCustomerId
                          ? "Select a customer first"
                          : isLoadingInvoices
                            ? "Loading invoices..."
                            : customerInvoices.length === 0
                              ? "No invoices found for this customer"
                              : "Select an invoice (optional)"
                      } />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="max-h-[200px]">
                    <SelectItem value="none">-- None --</SelectItem>
                    {customerInvoices.map((invoice) => (
                      <SelectItem key={invoice.id} value={invoice.id.toString()}>
                        {invoice.invoice_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  Link this follow-up to a specific invoice
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Follow-up Date */}
          <FormField
            control={form.control}
            name="followup_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Follow-up Date</FormLabel>
                <FormControl>
                  <Input
                    type="date"
                    value={field.value || ''}
                    onChange={(e) => field.onChange(e.target.value || undefined)}
                    min={tomorrow}
                  />
                </FormControl>
                <FormDescription>
                  Leave empty to auto-schedule (1 week from today)
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Satisfaction Level */}
          <FormField
            control={form.control}
            name="satisfaction_level"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Satisfaction Level</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  value={field.value || 'N/A'}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select satisfaction level" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="N/A">Not Applicable</SelectItem>
                    <SelectItem value="VERY_HAPPY">Very Happy</SelectItem>
                    <SelectItem value="HAPPY">Happy</SelectItem>
                    <SelectItem value="NEUTRAL">Neutral</SelectItem>
                    <SelectItem value="UNHAPPY">Unhappy</SelectItem>
                    <SelectItem value="VERY_UNHAPPY">Very Unhappy</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>
                  Expected or initial satisfaction level
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Return Likelihood */}
          <FormField
            control={form.control}
            name="return_likelihood"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Return Likelihood</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  value={field.value || 'UNKNOWN'}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select likelihood" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="UNKNOWN">Unknown</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="UNLIKELY">Unlikely</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>
                  Estimated likelihood of customer returning
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Notes */}
          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Notes</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Enter any notes or comments for this follow-up..."
                    className="min-h-[100px]"
                    value={field.value || ''}
                    onChange={(e) => field.onChange(e.target.value)}
                  />
                </FormControl>
                <FormDescription>
                  Additional information about this follow-up
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Request Recontact */}
          <FormField
            control={form.control}
            name="request_recontact"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                <FormControl>
                  <Checkbox
                    checked={field.value || false}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className="font-semibold">
                    Customer Requested Another Contact
                  </FormLabel>
                  <FormDescription>
                    Check if the customer explicitly asked for another follow-up
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />

          {/* Form Actions */}
          <div className="flex justify-end space-x-4 pt-6">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isLoadingCustomers}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Follow-Up'
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default CreateCustomerFollowUpPage;