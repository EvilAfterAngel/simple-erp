// payroll-management/features/deductions/components/DeductionForm.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { Deduction, DeductionCreatePayload } from "../types";

interface DeductionFormProps {
    initialData?: Deduction;
    isSubmitting?: boolean;
    onSubmit: (data: DeductionCreatePayload) => Promise<void>;
    onCancel: () => void;
}

export function DeductionForm({ initialData, isSubmitting = false, onSubmit, onCancel }: DeductionFormProps) {
    const [formData, setFormData] = useState<DeductionCreatePayload>({
        name: initialData?.name || "",
        description: initialData?.description || ""
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name.trim()) {
            return;
        }
        await onSubmit(formData);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">
                    {initialData ? "Edit Deduction" : "Create New Deduction"}
                </CardTitle>
            </CardHeader>
            <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="name" className="text-xs">
                            Name <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="e.g., Provident Fund, Income Tax"
                            disabled={isSubmitting}
                            className="h-9 text-sm"
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description" className="text-xs">
                            Description
                        </Label>
                        <Textarea
                            id="description"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Optional description"
                            disabled={isSubmitting}
                            rows={3}
                            className="text-sm"
                        />
                    </div>
                </CardContent>

                <CardFooter className="flex justify-end gap-2 border-t px-4 py-3">
                    <Button
                        variant="outline"
                        type="button"
                        onClick={onCancel}
                        disabled={isSubmitting}
                        size="sm"
                        className="h-8 text-xs"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={isSubmitting || !formData.name.trim()}
                        size="sm"
                        className="h-8 text-xs"
                    >
                        {isSubmitting && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                        {initialData ? "Update" : "Create"}
                    </Button>
                </CardFooter>
            </form>
        </Card>
    );
}