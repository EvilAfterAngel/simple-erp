'use client';

import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';

// No longer need to import PermissionProvider

const queryClient = new QueryClient();

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <QueryClientProvider client={queryClient}>
            {/* The AuthProvider will likely be in your root layout, wrapping this */}
            {children}
            <Toaster position="top-right" richColors />
        </QueryClientProvider>
    );
}