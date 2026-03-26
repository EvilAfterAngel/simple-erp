// payroll-management/features/payroll-periods/pages/PayrollPeriodsPage.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Calendar } from "lucide-react";

export default function PayrollPeriodsPage() {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" />
                    Payroll Periods
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Payroll periods module coming soon</p>
                    <Button className="mt-4" size="sm">
                        <Plus className="mr-2 h-4 w-4" />
                        Create Period
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}