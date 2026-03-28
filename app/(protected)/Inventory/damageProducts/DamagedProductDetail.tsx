// app\(protected)\Inventory\damageProducts\DamagedProductDetail.tsx
"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2, ShieldX } from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/context/AuthContext';
import * as DamagedProductApi from './actions/DamageProductsactions';
import { DamagedProduct } from './types/DamageProductsTypes';
import { formatDate, formatDateTime } from '@/lib/utils/utils';

export default function DamagedProductDetail({ id }: { id: number }) {
    const router = useRouter();
    const { can } = useAuth();
    const [record, setRecord] = useState<DamagedProduct | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchRecord = async () => {
            try {
                const data = await DamagedProductApi.getDamagedProductById(id);
                setRecord(data);
            } catch (error) {
                toast.error('Failed to load damaged product record');
                console.error(error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchRecord();
    }, [id]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    if (!record) {
        return <div>Record not found</div>;
    }

    // Check 'view' permission
    if (!can('view')) {
        return (
            <div className="w-full max-w-7xl mx-auto mt-8 text-center">
                <Card className="inline-block p-8 border-dashed border-red-500 bg-red-50">
                    <div className="flex flex-col items-center gap-4">
                        <ShieldX className="h-12 w-12 text-red-600" />
                        <h1 className="text-2xl font-bold text-red-700">Access Denied</h1>
                        <p className="text-red-600">You do not have permission to view this record.</p>
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="w-full max-w-4xl mx-auto mt-8">
            <Toaster richColors position="top-right" />

            <Button variant="ghost" onClick={() => router.back()} className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Damaged Product Details</CardTitle>
                    <Badge variant={record.is_active ? "default" : "destructive"}>
                        {record.is_active ? 'Active' : 'Deleted'}
                    </Badge>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <h3 className="text-sm font-medium text-muted-foreground">Product ID</h3>
                            <p className="text-lg">{record.product}</p>
                        </div>
                        <div>
                            <h3 className="text-sm font-medium text-muted-foreground">Product Name</h3>
                            <p className="text-lg">{record.product_name || 'N/A'}</p>
                        </div>
                        <div>
                            <h3 className="text-sm font-medium text-muted-foreground">Quantity</h3>
                            <p className="text-lg">{record.quantity}</p>
                        </div>
                        <div>
                            <h3 className="text-sm font-medium text-muted-foreground">Warehouse</h3>
                            <p className="text-lg">{record.warehouse_name || record.warehouse || 'N/A'}</p>
                        </div>
                        <div className="col-span-2">
                            <h3 className="text-sm font-medium text-muted-foreground">Reason</h3>
                            <p className="text-lg whitespace-pre-wrap">{record.reason}</p>
                        </div>
                        <div>
                            <h3 className="text-sm font-medium text-muted-foreground">Date Occurred</h3>
                            <p className="text-lg">{formatDate(record.date_occurred)}</p>
                        </div>
                    </div>

                    <Separator />

                    <div>
                        <h3 className="text-sm font-medium text-muted-foreground mb-2">Audit Information</h3>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-muted-foreground">Created By</p>
                                <p>{record.created_by_email || `User #${record.created_by}` || 'N/A'}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Created At</p>
                                <p>{record.created_at_local ? formatDateTime(record.created_at_local) : 'N/A'}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Last Updated By</p>
                                <p>{record.updated_by_email || `User #${record.updated_by}` || 'N/A'}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Last Updated At</p>
                                <p>{record.updated_at_local ? formatDateTime(record.updated_at_local) : 'N/A'}</p>
                            </div>
                            {record.deleted_at && (
                                <>
                                    <div>
                                        <p className="text-muted-foreground">Deleted At</p>
                                        <p>{formatDateTime(record.deleted_at)}</p>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end gap-4 pt-4">
                        <Button variant="outline" onClick={() => router.back()}>
                            Close
                        </Button>
                        {/* Edit button - requires 'edit' permission AND active record */}
                        {can('edit') && record.is_active && (
                            <Link href={`/Inventory/damageProducts/${record.id}/edit`}>
                                <Button>Edit Record</Button>
                            </Link>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}