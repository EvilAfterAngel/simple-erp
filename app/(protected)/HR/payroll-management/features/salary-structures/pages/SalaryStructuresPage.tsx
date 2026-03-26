// payroll-management/features/salary-structures/pages/SalaryStructuresPage.tsx
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, RefreshCw, Calculator } from "lucide-react";

export default function SalaryStructuresPage() {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    <Calculator className="h-4 w-4 text-primary" />
                    Salary Structures
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="text-center py-8">
                    <Calculator className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Salary structures module coming soon</p>
                    <Button className="mt-4" size="sm">
                        <Plus className="mr-2 h-4 w-4" />
                        Create Structure
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}