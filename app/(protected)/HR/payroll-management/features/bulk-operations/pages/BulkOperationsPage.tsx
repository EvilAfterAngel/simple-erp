// payroll-management/features/bulk-operations/pages/BulkOperationsPage.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCw, Trash2, CreditCard } from "lucide-react";

export default function BulkOperationsPage() {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 text-primary" />
                    Bulk Operations
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Button variant="outline" className="h-24 flex flex-col gap-2">
                        <RefreshCw className="h-6 w-6" />
                        <span className="text-xs">Bulk Generate</span>
                    </Button>
                    <Button variant="outline" className="h-24 flex flex-col gap-2">
                        <CreditCard className="h-6 w-6" />
                        <span className="text-xs">Bulk Payment</span>
                    </Button>
                    <Button variant="outline" className="h-24 flex flex-col gap-2 text-destructive">
                        <Trash2 className="h-6 w-6" />
                        <span className="text-xs">Bulk Delete</span>
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}