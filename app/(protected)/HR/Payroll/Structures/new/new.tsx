// app/(protected)/HR/Payroll/Structures/new/new.tsx

"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import Link from "next/link";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, PlusCircle, Trash2 } from "lucide-react";

import { createSalaryStructure, getAllowances, getDeductions, revalidatePayrollData } from "../../actions/practions";
import { getAllUsers } from "../../../../Settings/users/actions/userActions"; // Assuming you have this action
import { Allowance, Deduction, User } from "../../types/prtypes";

// Zod Schema for the entire form, including the dynamic arrays
const structureSchema = z.object({
  employee: z.string().min(1, { message: "An employee must be selected." }),
  basic_salary: z.coerce.number().min(0, "Basic salary must be a positive number."),
  overtime_rate: z.coerce.number().min(0, "Overtime rate must be a positive number."),
  bonus_percentage: z.coerce.number().min(0).max(100, "Bonus percentage cannot exceed 100."),
  allowances: z.array(z.object({
    allowance: z.string().min(1, "Please select an allowance."),
    is_percentage: z.boolean(),
    value: z.coerce.number().min(0, "Value must be a positive number."),
  })),
  deductions: z.array(z.object({
    deduction: z.string().min(1, "Please select a deduction."),
    is_percentage: z.boolean(),
    value: z.coerce.number().min(0, "Value must be a positive number."),
  })),
});

type StructureFormValues = z.infer<typeof structureSchema>;

export default function NewSalaryStructurePage() {
  const router = useRouter();
  const [dependencies, setDependencies] = useState<{ employees: User[]; allowances: Allowance[]; deductions: Deduction[] }>({
    employees: [],
    allowances: [],
    deductions: [],
  });
  const [isLoading, setIsLoading] = useState(true);

  const form = useForm<StructureFormValues>({
    resolver: zodResolver(structureSchema),
    defaultValues: {
      employee: "",
      basic_salary: 0,
      overtime_rate: 0,
      bonus_percentage: 100.00,
      allowances: [],
      deductions: [],
    },
  });

  const { fields: allowanceFields, append: appendAllowance, remove: removeAllowance } = useFieldArray({
    control: form.control,
    name: "allowances",
  });

  const { fields: deductionFields, append: appendDeduction, remove: removeDeduction } = useFieldArray({
    control: form.control,
    name: "deductions",
  });

  useEffect(() => {
    const fetchDependencies = async () => {
      setIsLoading(true);
      try {
        const [usersData, allowancesData, deductionsData] = await Promise.all([
          getAllUsers(), // Fetch all users
          getAllowances({ page_size: 1000 }), // Fetch all allowances
          getDeductions({ page_size: 1000 }), // Fetch all deductions
        ]);
        setDependencies({
          employees: usersData,
          allowances: allowancesData.results,
          deductions: deductionsData.results,
        });
      } catch (error) {
        toast.error("Failed to load required data for the form.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchDependencies();
  }, []);

  const onSubmit = async (values: StructureFormValues) => {
    try {
      const payload = {
        ...values,
        employee: parseInt(values.employee),
        allowances: values.allowances.map(a => ({ ...a, allowance: parseInt(a.allowance) })),
        deductions: values.deductions.map(d => ({ ...d, deduction: parseInt(d.deduction) })),
      };
      
      await createSalaryStructure(payload);
      toast.success("Salary structure created successfully!");
      await revalidatePayrollData();
      router.push("/HR/Payroll/Structures");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "An unknown error occurred.");
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-4">
        <Button asChild variant="outline">
          <Link href="/HR/Payroll/Structures"><ArrowLeft className="mr-2 h-4 w-4" /> Back to List</Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Create New Salary Structure</CardTitle>
          <CardDescription>Define the pay rules for a new employee.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              {/* Core Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="employee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Employee</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Select an employee" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {dependencies.employees.map(emp => (
                            <SelectItem key={emp.id} value={String(emp.id)}>{emp.full_name} ({emp.email})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="basic_salary"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Basic Salary (Monthly)</FormLabel>
                      <FormControl><Input type="number" placeholder="e.g., 30000" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="overtime_rate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Overtime Rate (Per Hour)</FormLabel>
                      <FormControl><Input type="number" placeholder="e.g., 250" step="0.01" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="bonus_percentage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bonus Percentage (of Basic)</FormLabel>
                      <FormControl><Input type="number" placeholder="e.g., 100" step="0.01" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Separator />

              {/* Dynamic Allowances */}
              <div>
                <h3 className="text-lg font-medium mb-2">Allowances</h3>
                <div className="space-y-4">
                  {allowanceFields.map((field, index) => (
                    <div key={field.id} className="flex items-start gap-4 p-4 border rounded-md">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-grow">
                        <FormField control={form.control} name={`allowances.${index}.allowance`} render={({ field }) => (
                          <FormItem><FormLabel>Type</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select allowance" /></SelectTrigger></FormControl><SelectContent>{dependencies.allowances.map(a => (<SelectItem key={a.id} value={String(a.id)}>{a.name}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name={`allowances.${index}.value`} render={({ field }) => (
                          <FormItem><FormLabel>Value</FormLabel><FormControl><Input type="number" placeholder="Amount or %" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name={`allowances.${index}.is_percentage`} render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-start rounded-lg border p-3 mt-7"><FormLabel className="text-sm font-normal mr-4">Is Percentage?</FormLabel><FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl></FormItem>
                        )}/>
                      </div>
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeAllowance(index)} className="mt-8"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  ))}
                </div>
                <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => appendAllowance({ allowance: "", is_percentage: false, value: 0 })}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Allowance
                </Button>
              </div>

              <Separator />

              {/* Dynamic Deductions */}
              <div>
                <h3 className="text-lg font-medium mb-2">Deductions</h3>
                <div className="space-y-4">
                  {deductionFields.map((field, index) => (
                    <div key={field.id} className="flex items-start gap-4 p-4 border rounded-md">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-grow">
                        <FormField control={form.control} name={`deductions.${index}.deduction`} render={({ field }) => (
                          <FormItem><FormLabel>Type</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select deduction" /></SelectTrigger></FormControl><SelectContent>{dependencies.deductions.map(d => (<SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name={`deductions.${index}.value`} render={({ field }) => (
                          <FormItem><FormLabel>Value</FormLabel><FormControl><Input type="number" placeholder="Amount or %" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name={`deductions.${index}.is_percentage`} render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-start rounded-lg border p-3 mt-7"><FormLabel className="text-sm font-normal mr-4">Is Percentage?</FormLabel><FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl></FormItem>
                        )}/>
                      </div>
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeDeduction(index)} className="mt-8"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  ))}
                </div>
                <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => appendDeduction({ deduction: "", is_percentage: false, value: 0 })}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Deduction
                </Button>
              </div>

              <div className="flex justify-end pt-8">
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Saving..." : "Save Structure"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}