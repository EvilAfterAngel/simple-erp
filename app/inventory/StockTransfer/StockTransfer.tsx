// app\inventory\StockTransfer\StockTransfer.tsx
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Toaster, toast } from 'sonner';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Product, StockTransferCreateDto, Warehouse } from '@/app/inventory/stock/types/stock';
import { createStockTransfer } from '../stock/actions/stock';

interface StockTransferFormProps {
  products: Product[];
  warehouses: Warehouse[];
  closeForm: () => void;
  onCreateTransfer: () => Promise<void>;
}

const formSchema = z.object({
  product: z.string().min(1, { message: "Please select a product." }),
  from_warehouse: z.string().min(1, { message: "Please select a source warehouse." }),
  to_warehouse: z.string()
    .min(1, { message: "Please select a destination warehouse." })
    .superRefine((val, ctx) => {
      const fromWarehouse = ctx.parent.from_warehouse;
      if (val && fromWarehouse && val === fromWarehouse) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Source and destination warehouses must be different",
        });
        return false;
      }
      return true;
    }),
  quantity: z.string()
    .min(1, { message: "Quantity is required" })
    .refine((val) => {
      const num = Number(val);
      return !isNaN(num) && num > 0;
    }, {
      message: "Quantity must be a positive number"
    }),
});

const StockTransferForm: React.FC<StockTransferFormProps> = ({ products, warehouses, closeForm, onCreateTransfer }) => {
  const [isCreating, setIsCreating] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      product: "",
      from_warehouse: "",
      to_warehouse: "",
      quantity: "1",
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsCreating(true);
    try {
      const createData: StockTransferCreateDto = {
        product: parseInt(values.product),
        from_warehouse: parseInt(values.from_warehouse),
        to_warehouse: parseInt(values.to_warehouse),
        quantity: Number(values.quantity),
      };

      await createStockTransfer(createData);
      toast.success("Stock transfer created successfully!");
      await onCreateTransfer();
      form.reset();

    } catch (error: any) {
      console.error("Error creating stock transfer:", error);
      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Failed to create stock transfer"
      );
    } finally {
      setIsCreating(false);
    }
  };
  const selectedFromWarehouse = form.watch("from_warehouse");
  return (
    <div className="container mx-auto py-10">
      <Toaster richColors position="top-center" />
      <Card className="max-w-7xl mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl">Create Stock Transfer</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="product"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={isCreating}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a product" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {products.map((product) => (
                          <SelectItem
                            key={product.id}
                            value={product.id.toString()}
                          >
                            {product.product_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Select the product to transfer
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="from_warehouse"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Source Warehouse</FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value);
                          if (form.getValues("to_warehouse") === value) {
                            form.setValue("to_warehouse", "");
                          }
                        }}
                        value={field.value}
                        disabled={isCreating}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select source warehouse" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {warehouses.map((warehouse) => (
                            <SelectItem
                              key={warehouse.id}
                              value={warehouse.id.toString()}
                            >
                              {warehouse.warehouse_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Warehouse to transfer from
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="to_warehouse"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Destination Warehouse</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={isCreating || !selectedFromWarehouse}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue
                              placeholder={
                                selectedFromWarehouse
                                  ? "Select destination warehouse"
                                  : "Select source warehouse first"
                              }
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {warehouses
                            .filter(wh => wh.id.toString() !== selectedFromWarehouse)
                            .map((warehouse) => (
                              <SelectItem
                                key={warehouse.id}
                                value={warehouse.id.toString()}
                              >
                                {warehouse.warehouse_name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Warehouse to transfer to
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantity</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Enter quantity"
                        min="1"
                        step="1"
                        {...field}
                        disabled={isCreating}
                      />
                    </FormControl>
                    <FormDescription>
                      Amount of product to transfer
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-4 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeForm}
                  disabled={isCreating}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isCreating}
                  className="min-w-32"
                >
                  {isCreating ? "Processing..." : "Create Transfer"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
};

export default StockTransferForm;