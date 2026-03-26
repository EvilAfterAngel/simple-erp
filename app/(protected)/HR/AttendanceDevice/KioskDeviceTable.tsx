// app\(protected)\HR\AttendanceDevice\KioskDeviceTable.tsx
'use client';

import React, { useState } from 'react';
import { MoreHorizontal, KeyRound, Edit, Trash2 } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { KioskDevice } from '@/app/(protected)/HR/actions/HRschema';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { KeyDisplayDialog } from './KeyDisplayDialog';
import { deleteKioskDevice, regenerateKioskKeys } from '@/app/(protected)/HR/actions/HRactions';

interface KioskDeviceTableProps {
    devices: KioskDevice[];
    onEdit: (device: KioskDevice) => void;
}

export function KioskDeviceTable({ devices, onEdit }: KioskDeviceTableProps) {
    const [keysToShow, setKeysToShow] = useState<{ apiKey: string, secretKey: string } | null>(null);

    const deleteMutation = useMutation({
        mutationFn: deleteKioskDevice,
        onSuccess: () => {
            toast.success('Kiosk device deleted successfully.');
            // React Query will automatically refetch the list
        },
        onError: (error) => {
            toast.error(`Error: ${error.message}`);
        },
    });

    const regenerateMutation = useMutation({
    mutationFn: regenerateKioskKeys,
    onSuccess: (data) => {
        console.log('Regenerate response:', data); // Check what the error response looks like
        
        if (data.success && data.data) {
            toast.success('Keys regenerated. Please copy the new secret key.');
            setKeysToShow({ apiKey: data.data.api_key, secretKey: data.data.secret_key });
        } else {
            
            toast.error('Failed to regenerate keys. Please try again.');
        }
        },
        onError: (error) => {
            toast.error(`Error: ${error.message}`);
        }
    });

    return (
        <>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-12">SL#</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Branch</TableHead>
                        <TableHead>API Key</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {devices.map((device, index) => (
                        <TableRow key={device.id}>
                            <TableCell className="font-medium">{index + 1}</TableCell>
                            <TableCell className="font-medium">{device.name}</TableCell>
                            <TableCell>{device.branch_name || 'N/A'}</TableCell>
                            <TableCell className="font-mono text-xs">{device.api_key.substring(0, 16)}...</TableCell>
                            <TableCell>
                                <Badge variant={device.is_active ? 'default' : 'destructive'}>
                                    {device.is_active ? 'Active' : 'Inactive'}
                                </Badge>
                            </TableCell>
                            <TableCell>{new Date(device.created_at).toLocaleDateString()}</TableCell>
                            <TableCell className="text-right">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                            <span className="sr-only">Open menu</span>
                                            <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => onEdit(device)}>
                                            <Edit className="mr-2 h-4 w-4" /> Edit
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => regenerateMutation.mutate(device.id)}>
                                            <KeyRound className="mr-2 h-4 w-4" /> Regenerate Keys
                                        </DropdownMenuItem>
                                        
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" className="w-full justify-start text-red-500 hover:text-red-600 px-2 py-1.5 text-sm font-normal">
                                                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This will permanently delete the "{device.name}" kiosk. This action cannot be undone.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => deleteMutation.mutate(device.id)} className="bg-red-500 hover:bg-red-600">
                                                        Delete
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            <KeyDisplayDialog
                isOpen={!!keysToShow}
                onClose={() => setKeysToShow(null)}
                apiKey={keysToShow?.apiKey || ''}
                secretKey={keysToShow?.secretKey || ''}
            />
        </>
    );
}