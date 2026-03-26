// app\(protected)\Sale\customers\customercreate.tsx
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createCustomer } from "./actions/customers";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Phone, MapPin, Home, Hash, User as UserIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

// Define the schema locally to ensure exact type matching
const customerCreateSchema = z.object({
  title: z.string().nullable(),
  customer_name: z.string().min(1, 'Customer name is required'),
  phone_number1: z.string().min(1, 'Primary phone number is required'),
  phone_number2: z.string().nullable(),
  address: z.string().min(1, 'Address is required'),
  post_code: z.string().nullable(),
  city: z.string().nullable(),
  house_or_flat_no: z.string().nullable(),
  is_active: z.boolean(), // Remove .default() to make it explicitly required
});

// Infer type from schema
type CustomerFormValues = z.infer<typeof customerCreateSchema>;

export default function CustomerCreate() {
  const router = useRouter();
  
  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerCreateSchema),
    defaultValues: {
      title: null,
      customer_name: "",
      phone_number1: "",
      phone_number2: null,
      address: "",
      post_code: null,
      city: null,
      house_or_flat_no: null,
      is_active: true, // Set default here instead of in schema
    },
  });

  const { isSubmitting } = form.formState;

  const onSubmit = async (data: CustomerFormValues) => {
    try {
      await createCustomer(data);
      toast.success("Customer created successfully");
      router.push("/Sale/customers");
      router.refresh();
    } catch (error: any) {
      toast.error("Failed to create customer", {
        description: error?.message || "Please try again"
      });
      console.error("Error creating customer:", error);
    }
  };

  const handleNullableChange = (field: any) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    field.onChange(value === "" ? null : value);
  };

  return (
    <Card className="max-w-3xl mx-auto mt-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserIcon className="h-5 w-5" />
          Create New Customer
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Title Field */}
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value || ""}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select title (optional)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Mr">Mr</SelectItem>
                        <SelectItem value="Sir">Sir</SelectItem>
                        <SelectItem value="Miss">Miss</SelectItem>
                        <SelectItem value="Mrs">Mrs</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Customer Name */}
              <FormField
                control={form.control}
                name="customer_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <UserIcon className="h-4 w-4" /> Full Name *
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="Enter customer name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Primary Phone */}
              <FormField
                control={form.control}
                name="phone_number1"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Phone className="h-4 w-4" /> Primary Phone *
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., 01712345678" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Secondary Phone */}
              <FormField
                control={form.control}
                name="phone_number2"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Phone className="h-4 w-4" /> Secondary Phone
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Alternative number (optional)"
                        value={field.value || ""}
                        onChange={handleNullableChange(field)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Address */}
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" /> Address *
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="Full street address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* House/Flat No */}
              <FormField
                control={form.control}
                name="house_or_flat_no"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Home className="h-4 w-4" /> House/Flat No
                    </FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., House #123" 
                        value={field.value || ""}
                        onChange={handleNullableChange(field)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* City */}
              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>City</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., Dhaka" 
                        value={field.value || ""}
                        onChange={handleNullableChange(field)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Postal Code */}
              <FormField
                control={form.control}
                name="post_code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Hash className="h-4 w-4" /> Postal Code
                    </FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., 1207" 
                        value={field.value || ""}
                        onChange={handleNullableChange(field)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Active Status */}
              <FormField
                control={form.control}
                name="is_active"
                render={({ field }) => (
                  <FormItem className="flex items-center space-x-2 space-y-0 pt-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        id="is_active"
                      />
                    </FormControl>
                    <FormLabel htmlFor="is_active" className="!mt-0 cursor-pointer">
                      Active Customer
                    </FormLabel>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <CardFooter className="flex justify-end gap-4 px-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/Sale/customers")}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating..." : "Create Customer"}
              </Button>
            </CardFooter>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}