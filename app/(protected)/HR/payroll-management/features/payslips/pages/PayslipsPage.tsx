// payroll-management/features/payslips/pages/PayslipsPage.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Receipt } from "lucide-react";

export default function PayslipsPage() {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-primary" />
                    Payslips
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="text-center py-8">
                    <Receipt className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Payslips module coming soon</p>
                    <Button className="mt-4" size="sm">
                        <Plus className="mr-2 h-4 w-4" />
                        Generate Payslip
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}