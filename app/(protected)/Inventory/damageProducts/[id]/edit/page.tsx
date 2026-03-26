// app\(protected)\Inventory\damageProducts\[id]\edit\page.tsx
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast, Toaster } from 'sonner';
import { Loader2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import * as DamagedProductApi from '../../actions/DamageProductsactions';
import * as T from '../../types/DamageProductsTypes';
import { getWarehouses } from '@/app/(protected)/Settings/warehouse/actions/Warehouseactions';
import { Warehouse } from '@/app/(protected)/Settings/warehouse/types/WarehouseTypes';

export default function EditDamagedProductPage() {
    const params = useParams();
    const router = useRouter();
    const id = parseInt(params.id as string);
    
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);

    const form = useForm<T.DamagedProductPayload>({
        resolver: zodResolver(T.damagedProductPayloadSchema),
        defaultValues: {
            product: 0,
            quantity: 1,
            reason: '',
            warehouse: null,
        },
    });

    // Load warehouses and the record data
    useEffect(() => {
        const loadData = async () => {
            try {
                const [warehouseData, record] = await Promise.all([
                    getWarehouses({ page_size: 1000 }),
                    DamagedProductApi.getDamagedProductById(id)
                ]);
                
                setWarehouses(warehouseData.results.filter(w => w.is_active));
                
                // Populate form with existing data
                form.reset({
                    product: record.product,
                    quantity: record.quantity,
                    reason: record.reason,
                    warehouse: record.warehouse,
                });
            } catch (error) {
                toast.error('Failed to load record');
                router.push('/Inventory/damageProducts');
            } finally {
                setIsLoading(false);
            }
        };
        
        if (!isNaN(id)) {
            loadData();
        }
    }, [id, form, router]);

    const onSubmit = async (values: T.DamagedProductPayload) => {
        setIsSubmitting(true);
        try {
            await DamagedProductApi.updateDamagedProduct(id, values);
            toast.success('Record updated successfully');
            router.push(`/Inventory/damageProducts/${id}`);
        } catch (error: any) {
            toast.error('Failed to update', { description: error?.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="container mx-auto py-8 max-w-2xl">
            <Toaster richColors position="top-right" />
            
            <Button variant="ghost" onClick={() => router.back()} className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>

            <Card>
                <CardHeader>
                    <CardTitle>Edit Damaged Product Record</CardTitle>
                </CardHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)}>
                        <CardContent className="space-y-4">
                            <FormField
                                control={form.control}
                                name="product"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Product ID</FormLabel>
                                        <FormControl>
                                            <Input 
                                                type="number" 
                                                {...field} 
                                                onChange={e => field.onChange(parseInt(e.target.value))}
                                                disabled // Usually you don't change the product
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="quantity"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Quantity</FormLabel>
                                        <FormControl>
                                            <Input 
                                                type="number" 
                                                {...field}
                                                onChange={e => field.onChange(parseInt(e.target.value))}
                                                min="1"
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="warehouse"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Warehouse</FormLabel>
                                        <Select
                                            onValueChange={(value) => field.onChange(value === "none" ? null : parseInt(value))}
                                            value={field.value?.toString() ?? ''}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select a warehouse" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="none">No Warehouse</SelectItem>
                                                {warehouses.map((w) => (
                                                    <SelectItem key={w.id} value={String(w.id)}>
                                                        {w.warehouse_name}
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
                                name="reason"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Reason</FormLabel>
                                        <FormControl>
                                            <Textarea {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                        <CardFooter className="flex justify-end gap-4">
                            <Button type="button" variant="outline" onClick={() => router.back()}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Update Record
                            </Button>
                        </CardFooter>
                    </form>
                </Form>
            </Card>
        </div>
    );
}