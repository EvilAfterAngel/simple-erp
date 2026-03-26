import React, { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Plus, X } from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Product, StockTransferCreateDto, Warehouse } from '@/app/(protected)/Inventory/stock/types/stock';
import { createStockTransfer } from '../stock/actions/stock';

interface StockTransferFormProps {
  products: Product[];
  warehouses: Warehouse[];
  closeForm: () => void;
  onCreateTransfer: () => Promise<void>;
}

const formSchema = z.object({
  from_warehouse_id: z.string().min(1, { message: "Please select a source warehouse." }),
  to_warehouse_id: z.string().min(1, { message: "Please select a destination warehouse." }),
  items: z.array(z.object({
    product_id: z.string().min(1, { message: "Please select a product." }),
    quantity: z.string()
      .min(1, { message: "Quantity is required" })
      .refine((val) => {
        const num = Number(val);
        return !isNaN(num) && num > 0;
      }, { message: "Quantity must be a positive number" }),
  })).min(1, { message: "Add at least one product to transfer" }),
}).refine((data) => data.from_warehouse_id !== data.to_warehouse_id, {
  message: "Source and destination warehouses must be different",
  path: ["to_warehouse_id"],
});

type FormData = z.infer<typeof formSchema>;

const StockTransferForm: React.FC<StockTransferFormProps> = ({ 
  products, 
  warehouses, 
  closeForm, 
  onCreateTransfer 
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [addQuantity, setAddQuantity] = useState(1);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      from_warehouse_id: "",
      to_warehouse_id: "",
      items: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items"
  });

  const selectedFromWarehouse = form.watch("from_warehouse_id");

  const addItem = () => {
    if (!selectedProduct) {
      toast.error("Please select a product");
      return;
    }
    
    append({
      product_id: selectedProduct.id.toString(),
      quantity: addQuantity.toString(),
    });
    
    setSelectedProduct(null);
    setAddQuantity(1);
  };

  const onSubmit = async (values: FormData) => {
    setIsCreating(true);
    try {
      const createData: StockTransferCreateDto = {
        from_warehouse_id: parseInt(values.from_warehouse_id),
        to_warehouse_id: parseInt(values.to_warehouse_id),
        items: values.items.map(item => ({
          product_id: parseInt(item.product_id),
          quantity: parseInt(item.quantity),
        })),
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

  return (
    <div className="container mx-auto py-10">
      <Card className="max-w-7xl mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl">Create Stock Transfer</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="from_warehouse_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Source Warehouse</FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value);
                          if (form.getValues("to_warehouse_id") === value) {
                            form.setValue("to_warehouse_id", "");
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
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="to_warehouse_id"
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
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="border rounded-lg p-4">
                <h3 className="font-medium mb-4">Products to Transfer</h3>
                
                {/* Add Product Section */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <FormLabel>Product</FormLabel>
                    <Select
                      onValueChange={(value) => {
                        const product = products.find(p => p.id.toString() === value);
                        setSelectedProduct(product || null);
                      }}
                      value={selectedProduct?.id.toString() || ""}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select product" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((product) => (
                          <SelectItem key={product.id} value={product.id.toString()}>
                            {product.product_name} ({product.product_sku})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <FormLabel>Quantity</FormLabel>
                    <Input
                      type="number"
                      min="1"
                      value={addQuantity}
                      onChange={(e) => setAddQuantity(Number(e.target.value) || 1)}
                    />
                  </div>
                  
                  <div className="flex items-end">
                    <Button 
                      type="button" 
                      onClick={addItem}
                      disabled={!selectedProduct}
                      className="w-full"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Product
                    </Button>
                  </div>
                </div>

                {/* Items Table */}
                {fields.length > 0 && (
                  <div className="border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Product</TableHead>
                          <TableHead>SKU</TableHead>
                          <TableHead className="text-right">Quantity</TableHead>
                          <TableHead className="w-[50px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {fields.map((field, index) => {
                          const product = products.find(
                            p => p.id.toString() === field.product_id
                          );
                          return (
                            <TableRow key={field.id}>
                              <TableCell>{product?.product_name}</TableCell>
                              <TableCell>{product?.product_sku}</TableCell>
                              <TableCell className="text-right">{field.quantity}</TableCell>
                              <TableCell>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => remove(index)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
                
                {form.formState.errors.items && (
                  <p className="text-sm text-red-500 mt-2">
                    {form.formState.errors.items.message}
                  </p>
                )}
              </div>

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
                  disabled={isCreating || fields.length === 0}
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