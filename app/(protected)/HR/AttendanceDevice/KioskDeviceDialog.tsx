// app\(protected)\HR\AttendanceDevice\KioskDeviceDialog.tsx
'use client';

import React from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { KioskDeviceCreatePayload, kioskDeviceFormSchema } from '@/app/(protected)/HR/actions/HRschema';
import { KioskDevice } from '@/app/(protected)/HR/actions/HRschema';
import { Branch } from '@/app/(protected)/Settings/branch/types/branchtypes';
import { Dialog,DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { createKioskDevice, updateKioskDevice } from '@/app/(protected)/HR/actions/HRactions';

interface KioskDeviceDialogProps {
    isOpen: boolean;
    onClose: () => void;
    device: KioskDevice | null;
    branches: Branch[];
}

export function KioskDeviceDialog({ isOpen, onClose, device, branches }: KioskDeviceDialogProps) {
    const isEditMode = !!device;

    const form = useForm<KioskDeviceCreatePayload>({
        resolver: zodResolver(kioskDeviceFormSchema),
        defaultValues: {
            name: device?.name || '',
            branch: device?.branch || 0,
            is_active: device?.is_active ?? true,
        },
    });

    const mutation = useMutation({
    mutationFn: (data: KioskDeviceCreatePayload) => {
        if (isEditMode && device) {
            return updateKioskDevice(device.id, data);
        }
        return createKioskDevice(data);
    },
    onSuccess: (result) => {
        if (result.success) {
            toast.success(`Device ${isEditMode ? 'updated' : 'created'} successfully!`);
            onClose();
        } else {
            // Since there's no error property, show a generic error message
            // You might want to check if the API returns an error message in a different way
            toast.error(`Failed to ${isEditMode ? 'update' : 'create'} device. Please try again.`);
        }
    },
    onError: (error) => {
        toast.error(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
});
    
    const onSubmit: SubmitHandler<KioskDeviceCreatePayload> = (data) => {
        mutation.mutate(data);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{isEditMode ? 'Edit Kiosk Device' : 'Create New Kiosk Device'}</DialogTitle>
                    <DialogDescription>
                        {isEditMode && device ? `Update the details for "${device.name}".` : 'Fill out the form to add a new device.'}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Device Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., Front Door Tablet" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="branch"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Branch</FormLabel>
                                    <Select 
                                        onValueChange={(value) => field.onChange(Number(value))} 
                                        defaultValue={field.value ? String(field.value) : undefined}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select a branch" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {branches.map(b => (
                                                <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="is_active"
                            render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                    <div className="space-y-0.5">
                                        <FormLabel>Active Status</FormLabel>
                                    </div>
                                    <FormControl>
                                        <Switch
                                            checked={field.value}
                                            onCheckedChange={field.onChange}
                                        />
                                    </FormControl>
                                </FormItem>
                            )}
                        />
                        <Button type="submit" disabled={mutation.isPending}>
                            {mutation.isPending ? 'Saving...' : (isEditMode ? 'Save Changes' : 'Create Device')}
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}