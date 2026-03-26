// payroll-management/features/tax-reports/pages/TaxReportsPage.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, FileText } from "lucide-react";

export default function TaxReportsPage() {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    Tax Reports
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="text-center py-8">
                    <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Tax reports module coming soon</p>
                    <Button className="mt-4" size="sm">
                        <BarChart3 className="mr-2 h-4 w-4" />
                        Generate Report
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}