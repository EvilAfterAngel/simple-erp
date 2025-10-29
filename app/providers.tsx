'use client';

import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { PermissionProvider } from '@/context/PermissionContext';

const queryClient = new QueryClient();

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <QueryClientProvider client={queryClient}>
            <PermissionProvider>
                {children}
                <Toaster position="top-right" richColors />
            </PermissionProvider>
        </QueryClientProvider>
    );
}