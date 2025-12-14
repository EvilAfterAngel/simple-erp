// app/(protected)/Sale/CustomerFollowUp/[id]/page.tsx

'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeftIcon, Loader2, CalendarIcon, CheckCircle, XCircle } from 'lucide-react';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { getCustomerFollowUpById, markFollowUpCompleted, updateCustomerFollowUp } from '../actions/followupActions';
import { UpdateCustomerFollowUpSchema, UpdateCustomerFollowUpPayload, CustomerFollowUp } from '../types/types';


const UpdateCustomerFollowUpPage = () => {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMarkingCompleted, setIsMarkingCompleted] = useState(false);
  const [followUp, setFollowUp] = useState<CustomerFollowUp | null>(null);

  // Initialize form
  const form = useForm<UpdateCustomerFollowUpPayload>({
    resolver: zodResolver(UpdateCustomerFollowUpSchema),
    defaultValues: {
      notes: '',
      satisfaction_level: 'N/A',
      request_recontact: false,
      return_likelihood: 'UNKNOWN',
      status: 'PENDING',
    },
  });

  // Fetch follow-up data
  useEffect(() => {
    const fetchFollowUp = async () => {
      if (!id) return;
      
      setIsLoading(true);
      try {
        const data = await getCustomerFollowUpById(parseInt(id));
        setFollowUp(data);
        
        // Set form values
        form.reset({
          notes: data.notes || '',
          satisfaction_level: data.satisfaction_level,
          request_recontact: data.request_recontact,
          return_likelihood: data.return_likelihood,
          status: data.status,
        });
      } catch (error: any) {
        console.error('Failed to fetch follow-up:', error);
        toast.error('Failed to load follow-up', {
          description: error.message || 'Please try again.',
        });
        router.push('/Sale/CustomerFollowUp');
      } finally {
        setIsLoading(false);
      }
    };

    fetchFollowUp();
  }, [id, form, router]);

  const onSubmit = async (data: UpdateCustomerFollowUpPayload) => {
    if (!followUp) return;
    
    setIsSubmitting(true);
    try {
      await updateCustomerFollowUp(followUp.id, data);
      toast.success('Follow-up updated successfully!');
      router.refresh();
      // Refresh the data
      const updatedData = await getCustomerFollowUpById(followUp.id);
      setFollowUp(updatedData);
    } catch (error: any) {
      console.error('Failed to update follow-up:', error);
      toast.error('Failed to update follow-up', {
        description: error.message || 'Please check your input and try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkCompleted = async () => {
    if (!followUp) return;
    
    setIsMarkingCompleted(true);
    try {
      await markFollowUpCompleted(followUp.id);
      toast.success('Follow-up marked as completed!');
      router.refresh();
      // Refresh the data
      const updatedData = await getCustomerFollowUpById(followUp.id);
      setFollowUp(updatedData);
      form.setValue('status', 'COMPLETED');
    } catch (error: any) {
      console.error('Failed to mark as completed:', error);
      toast.error('Failed to mark as completed', {
        description: error.message || 'Please try again.',
      });
    } finally {
      setIsMarkingCompleted(false);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      PENDING: { variant: 'warning', text: 'Pending' },
      COMPLETED: { variant: 'success', text: 'Completed' },
      RESCHEDULED: { variant: 'secondary', text: 'Rescheduled' },
      CANCELLED: { variant: 'destructive', text: 'Cancelled' },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || { variant: 'default', text: status };
    return <Badge variant={config.variant as any}>{config.text}</Badge>;
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-4 max-w-4xl">
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2">Loading follow-up details...</span>
        </div>
      </div>
    );
  }

  if (!followUp) {
    return (
      <div className="container mx-auto p-4 max-w-4xl">
        <div className="text-center py-12">
          <h2 className="text-2xl font-semibold mb-4">Follow-up not found</h2>
          <Button onClick={() => router.push('/Sale/CustomerFollowUp')}>
            Back to Follow-ups
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 max-w-6xl">
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={handleCancel}
          className="mb-4"
        >
          <ArrowLeftIcon className="mr-2 h-4 w-4" />
          Back to Follow-Ups
        </Button>
        
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold">Update Follow-Up</h1>
            <p className="text-muted-foreground mt-2">
              Customer: <span className="font-semibold">{followUp.customer_name}</span>
              {followUp.invoice_number && (
                <span className="ml-4">
                  Invoice: <span className="font-semibold">#{followUp.invoice_number}</span>
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            {getStatusBadge(followUp.status)}
            <span className="text-sm text-muted-foreground">
              Created: {followUp.created_at}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column - Information Card */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Follow-up Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">Customer</h3>
              <p className="text-lg font-semibold">{followUp.customer_name}</p>
            </div>
            
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">Scheduled Date</h3>
              <div className="flex items-center mt-1">
                <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                <p className="text-lg font-semibold">{followUp.followup_date}</p>
              </div>
            </div>
            
            {followUp.completed_date && followUp.completed_date !== 'N/A' && (
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Completed Date</h3>
                <div className="flex items-center mt-1">
                  <CheckCircle className="mr-2 h-4 w-4 text-green-500" />
                  <p className="text-lg font-semibold">{followUp.completed_date}</p>
                </div>
              </div>
            )}
            
            {followUp.status === 'CANCELLED' && (
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Status</h3>
                <div className="flex items-center mt-1">
                  <XCircle className="mr-2 h-4 w-4 text-red-500" />
                  <p className="text-lg font-semibold">Cancelled</p>
                </div>
              </div>
            )}
            
            <Separator />
            
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-muted-foreground">Created By</h3>
              <p>{followUp.created_by_email}</p>
              <p className="text-sm text-muted-foreground">
                on {followUp.created_at}
              </p>
            </div>
            
            {followUp.status === 'PENDING' && (
              <Button 
                onClick={handleMarkCompleted}
                disabled={isMarkingCompleted}
                className="w-full"
              >
                {isMarkingCompleted ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Marking...
                  </>
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Mark as Completed
                  </>
                )}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Right column - Update Form */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Update Follow-up Information</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  {/* Status */}
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          value={field.value ?? ""}
                          disabled={followUp.status === 'COMPLETED'}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="PENDING">Pending</SelectItem>
                            <SelectItem value="COMPLETED">Completed</SelectItem>
                            <SelectItem value="RESCHEDULED">Rescheduled</SelectItem>
                            <SelectItem value="CANCELLED">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                        {followUp.status === 'COMPLETED' && (
                          <FormDescription className="text-amber-600">
                            Completed follow-ups cannot be changed back to pending.
                          </FormDescription>
                        )}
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
                        <Select onValueChange={field.onChange} value={field.value}>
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
                          Customer's satisfaction level after the follow-up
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
                        <Select onValueChange={field.onChange} value={field.value}>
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
                          Estimated likelihood of customer returning based on this interaction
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
                            placeholder="Enter detailed notes from the follow-up interaction..."
                            className="min-h-[150px]"
                            value={field.value ?? ''}
                            onChange={(e) => field.onChange(e.target.value)}
                          />
                        </FormControl>
                        <FormDescription>
                          Detailed notes about the customer interaction, feedback, and any follow-up actions needed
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
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="font-semibold">
                            Customer Requested Another Contact
                          </FormLabel>
                          <FormDescription>
                            Check this if the customer explicitly asked for another follow-up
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
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        'Update Follow-Up'
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default UpdateCustomerFollowUpPage;