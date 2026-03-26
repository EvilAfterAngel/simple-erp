// Projects/features/entries/components/EntryForm.tsx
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
import { entrySchema, EntryFormData, ProjectEntryCreatePayload, ProjectLogNote } from "../../../types/entry-types";

interface EntryFormProps {
    initialData?: Partial<ProjectEntryCreatePayload> & { id?: number };
    projects: Array<{ id: number; name: string }>;
    isSubmitting: boolean;
    onSubmit: (data: ProjectEntryCreatePayload) => void;
    onCancel: () => void;
    isEditing?: boolean;
}

export function EntryForm({
    initialData,
    projects,
    isSubmitting,
    onSubmit,
    onCancel,
    isEditing = false,
}: EntryFormProps) {
    const [notes, setNotes] = useState<ProjectLogNote[]>(initialData?.notes || []);
    const [noteTitle, setNoteTitle] = useState("");
    const [noteContent, setNoteContent] = useState("");

    const form = useForm<EntryFormData>({
        resolver: zodResolver(entrySchema),
        defaultValues: {
            project_id: initialData?.project_id || 0,
            entry_type: initialData?.entry_type || "EXPENSE",
            title: initialData?.title || "",
            amount: initialData?.amount || 0,
            notes: initialData?.notes || [],
        },
    });

    const addNote = () => {
        if (noteTitle.trim() && noteContent.trim()) {
            setNotes([...notes, { title: noteTitle.trim(), content: noteContent.trim() }]);
            setNoteTitle("");
            setNoteContent("");
        }
    };

    const removeNote = (index: number) => {
        const updated = [...notes];
        updated.splice(index, 1);
        setNotes(updated);
    };

    const handleSubmit = (data: EntryFormData) => {
        onSubmit({
            ...data,
            notes,
        });
    };

    return (
        <Card className="w-full max-w-2xl mx-auto">
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    {isEditing ? "Edit Entry" : "Record New Entry"}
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

                        {/* Entry Type and Amount */}
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="entry_type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs">
                                            Entry Type <span className="text-destructive">*</span>
                                        </FormLabel>
                                        <Select
                                            value={field.value}
                                            onValueChange={field.onChange}
                                            disabled={isSubmitting}
                                        >
                                            <FormControl>
                                                <SelectTrigger className="h-9 text-sm">
                                                    <SelectValue placeholder="Select type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="EXPENSE">Expense</SelectItem>
                                                <SelectItem value="INCOME">Income</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="amount"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs">
                                            Amount (Tk) <span className="text-destructive">*</span>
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
                        </div>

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
                                            placeholder="e.g., Office Supplies, Client Payment"
                                            disabled={isSubmitting}
                                            className="h-9 text-sm"
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Notes */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <FormLabel className="text-xs">Notes (Optional)</FormLabel>
                                <div className="flex gap-2">
                                    <Input
                                        placeholder="Note title"
                                        value={noteTitle}
                                        onChange={(e) => setNoteTitle(e.target.value)}
                                        className="h-7 text-xs w-32"
                                        disabled={isSubmitting}
                                    />
                                    <Input
                                        placeholder="Note content"
                                        value={noteContent}
                                        onChange={(e) => setNoteContent(e.target.value)}
                                        className="h-7 text-xs w-48"
                                        disabled={isSubmitting}
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={addNote}
                                        disabled={isSubmitting || !noteTitle.trim() || !noteContent.trim()}
                                        className="h-7 text-xs"
                                    >
                                        <Plus className="h-3 w-3 mr-1" />
                                        Add
                                    </Button>
                                </div>
                            </div>

                            {notes.length > 0 && (
                                <div className="space-y-2">
                                    {notes.map((note, index) => (
                                        <div key={index} className="flex items-center justify-between p-2 bg-muted/30 rounded-md">
                                            <div>
                                                <p className="text-xs font-medium">{note.title}</p>
                                                <p className="text-xs text-muted-foreground">{note.content}</p>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeNote(index)}
                                                className="h-6 w-6 p-0"
                                            >
                                                <XCircle className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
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
                            {isEditing ? "Save Changes" : "Record Entry"}
                        </Button>
                    </CardFooter>
                </form>
            </Form>
        </Card>
    );
}