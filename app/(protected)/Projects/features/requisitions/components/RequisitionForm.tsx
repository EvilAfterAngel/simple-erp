// Projects/features/requisitions/components/RequisitionForm.tsx
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Plus, XCircle } from "lucide-react";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Types and Schemas
import { requisitionSchema, RequisitionFormData, BudgetRequisitionCreatePayload, RequisitionJustification } from "../../../types/requisition-types";

interface RequisitionFormProps {
    initialData?: (Partial<BudgetRequisitionCreatePayload> & { id?: number }) | null;
    projects: Array<{ id: number; name: string }>;
    isSubmitting: boolean;
    onSubmit: (data: BudgetRequisitionCreatePayload) => void;
    onCancel: () => void;
    isEditing?: boolean;
}

export function RequisitionForm({
    initialData,
    projects,
    isSubmitting,
    onSubmit,
    onCancel,
    isEditing = false,
}: RequisitionFormProps) {
    const [justifications, setJustifications] = useState<RequisitionJustification[]>(
        initialData?.justifications || [{ title: "", content: "" }]
    );

    const form = useForm<RequisitionFormData>({
        resolver: zodResolver(requisitionSchema),
        defaultValues: {
            project_id: initialData?.project_id || 0,
            title: initialData?.title || "",
            requested_amount: initialData?.requested_amount ? Number(initialData.requested_amount) : 0,
            justifications: initialData?.justifications || [{ title: "", content: "" }],
        },
    });

    const addJustification = () => {
        setJustifications([...justifications, { title: "", content: "" }]);
    };

    const removeJustification = (index: number) => {
        if (justifications.length > 1) {
            const updated = [...justifications];
            updated.splice(index, 1);
            setJustifications(updated);
        }
    };

    const updateJustification = (index: number, field: keyof RequisitionJustification, value: string) => {
        const updated = [...justifications];
        updated[index] = { ...updated[index], [field]: value };
        setJustifications(updated);
    };

    const handleSubmit = (data: RequisitionFormData) => {
        onSubmit({
            ...data,
            justifications,
        });
    };

    return (
        <Card className="w-full max-w-2xl mx-auto">
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    {isEditing ? "Edit Requisition" : "Create New Requisition"}
                </CardTitle>
            </CardHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)}>
                    <CardContent className="space-y-4">
                        {/* Project Selection */}
                        <FormField
                            control={form.control}
                            name="project_id"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">
                                        Project <span className="text-destructive">*</span>
                                    </FormLabel>
                                    <Select
                                        value={field.value?.toString()}
                                        onValueChange={(value) => field.onChange(parseInt(value))}
                                        disabled={isSubmitting || isEditing}
                                    >
                                        <FormControl>
                                            <SelectTrigger className="h-9 text-sm">
                                                <SelectValue placeholder="Select a project" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {projects.map((project) => (
                                                <SelectItem key={project.id} value={project.id.toString()}>
                                                    {project.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Title */}
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">
                                        Title <span className="text-destructive">*</span>
                                    </FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            placeholder="e.g., Equipment Purchase, Marketing Campaign"
                                            disabled={isSubmitting}
                                            className="h-9 text-sm"
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Amount */}
                        <FormField
                            control={form.control}
                            name="requested_amount"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">
                                        Requested Amount (Tk) <span className="text-destructive">*</span>
                                    </FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">৳</span>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                {...field}
                                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                                placeholder="0.00"
                                                disabled={isSubmitting}
                                                className="pl-7 h-9 text-sm"
                                            />
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Justifications */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <FormLabel className="text-xs">
                                    Justifications <span className="text-destructive">*</span>
                                </FormLabel>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={addJustification}
                                    disabled={isSubmitting}
                                    className="h-7 text-xs"
                                >
                                    <Plus className="h-3 w-3 mr-1" />
                                    Add
                                </Button>
                            </div>

                            {justifications.map((just, index) => (
                                <div key={index} className="space-y-2 p-3 border rounded-md bg-muted/30">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium">Item {index + 1}</span>
                                        {index > 0 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeJustification(index)}
                                                disabled={isSubmitting}
                                                className="h-6 w-6 p-0"
                                            >
                                                <XCircle className="h-3 w-3" />
                                            </Button>
                                        )}
                                    </div>
                                    <Input
                                        placeholder="Title (e.g., Equipment, Labor)"
                                        value={just.title}
                                        onChange={(e) => updateJustification(index, "title", e.target.value)}
                                        disabled={isSubmitting}
                                        className="h-8 text-sm"
                                    />
                                    <Textarea
                                        placeholder="Detailed explanation..."
                                        value={just.content}
                                        onChange={(e) => updateJustification(index, "content", e.target.value)}
                                        disabled={isSubmitting}
                                        rows={2}
                                        className="text-sm"
                                    />
                                </div>
                            ))}
                        </div>
                    </CardContent>

                    <CardFooter className="flex justify-end gap-2 border-t px-4 py-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onCancel}
                            disabled={isSubmitting}
                            size="sm"
                            className="h-8 text-xs"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            size="sm"
                            className="h-8 text-xs"
                        >
                            {isSubmitting && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                            {isEditing ? "Save Changes" : "Submit Requisition"}
                        </Button>
                    </CardFooter>
                </form>
            </Form>
        </Card>
    );
}