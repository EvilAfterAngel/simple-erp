// Projects/features/projects/components/ProjectForm.tsx
"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Users, ChevronsUpDown, X } from "lucide-react";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

// Types and Schemas
import { projectSchema, ProjectFormData } from "../../../types/project-types";
import { getUserInitials } from "@/lib/utils/utils";


interface CentralCash {
    id: number;
    name: string;
    balance: string;
    location?: string;
}

interface User {
    id: number;
    email: string;
    full_name: string;
    first_name?: string;
    last_name?: string;
}

interface ProjectFormProps {
    initialData?: Partial<ProjectFormData> & { id?: number };
    fundingSources: CentralCash[];
    availableUsers: User[];
    isSubmitting: boolean;
    onSubmit: (data: {
        name: string;
        description: string;
        funding_source?: number | null;
        member_ids?: number[]
    }) => void;  // Allow null
    onCancel: () => void;
    isEditing?: boolean;
}

export function ProjectForm({
    initialData,
    fundingSources,
    availableUsers,
    isSubmitting,
    onSubmit,
    onCancel,
    isEditing = false,
}: ProjectFormProps) {
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    const form = useForm<ProjectFormData>({
        resolver: zodResolver(projectSchema),
        defaultValues: {
            name: initialData?.name || "",
            description: initialData?.description || "",
            funding_source: initialData?.funding_source,
            member_ids: initialData?.member_ids || [],
        },
    });

    const selectedMemberIds = form.watch("member_ids") || [];
    const selectedUsers = availableUsers.filter(user => selectedMemberIds.includes(user.id));

    const filteredUsers = availableUsers.filter(user => {
        const fullName = user.full_name || `${user.first_name || ""} ${user.last_name || ""}`.trim();
        return fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.email.toLowerCase().includes(searchQuery.toLowerCase());
    });

    const handleMemberToggle = (userId: number) => {
        const currentMembers = selectedMemberIds;
        const newMembers = currentMembers.includes(userId)
            ? currentMembers.filter(id => id !== userId)
            : [...currentMembers, userId];
        form.setValue("member_ids", newMembers);
    };

    const handleSubmit = (data: ProjectFormData) => {
        onSubmit({
            ...data,
            funding_source: data.funding_source === null ? undefined : data.funding_source,
        });
    };

    return (
        <Card className="w-full max-w-2xl mx-auto">
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    {isEditing ? "Edit Project" : "Create New Project"}
                </CardTitle>
            </CardHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)}>
                    <CardContent className="space-y-4">
                        {/* Project Name */}
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">
                                        Project Name <span className="text-destructive">*</span>
                                    </FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            placeholder="Enter project name"
                                            disabled={isSubmitting}
                                            className="h-9 text-sm"
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Description */}
                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">
                                        Description <span className="text-destructive">*</span>
                                    </FormLabel>
                                    <FormControl>
                                        <Textarea
                                            {...field}
                                            placeholder="Describe the project purpose and goals..."
                                            disabled={isSubmitting}
                                            rows={4}
                                            className="text-sm"
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Funding Source */}
                        <FormField
                            control={form.control}
                            name="funding_source"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Funding Source (Optional)</FormLabel>
                                    <Select
                                        value={field.value?.toString()}
                                        onValueChange={(value) => field.onChange(value ? parseInt(value) : undefined)}
                                        disabled={isSubmitting}
                                    >
                                        <FormControl>
                                            <SelectTrigger className="h-9 text-sm">
                                                <SelectValue placeholder="Select a funding source" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="none">None (Not Required)</SelectItem>
                                            {fundingSources.map((source) => (
                                                <SelectItem key={source.id} value={source.id.toString()}>
                                                    {source.name} ({source.location || "Main"}) - Balance: {source.balance}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <p className="text-xs text-muted-foreground">
                                        Required if project needs initial funding or fund reversal on deletion
                                    </p>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* Team Members */}
                        <FormField
                            control={form.control}
                            name="member_ids"
                            render={() => (
                                <FormItem>
                                    <FormLabel className="text-xs">Team Members</FormLabel>
                                    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                                        <PopoverTrigger asChild>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="w-full justify-between h-auto min-h-9"
                                                disabled={isSubmitting}
                                            >
                                                <div className="flex flex-wrap gap-1 max-w-[calc(100%-2rem)]">
                                                    {selectedUsers.length > 0 ? (
                                                        selectedUsers.map(user => (
                                                            <Badge key={user.id} variant="secondary" className="text-xs">
                                                                {user.full_name || `${user.first_name} ${user.last_name}`.trim()}
                                                            </Badge>
                                                        ))
                                                    ) : (
                                                        <span className="text-muted-foreground text-sm">
                                                            Select team members...
                                                        </span>
                                                    )}
                                                </div>
                                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-[400px] p-0" align="start">
                                            <Command>
                                                <CommandInput
                                                    placeholder="Search users..."
                                                    value={searchQuery}
                                                    onValueChange={setSearchQuery}
                                                />
                                                <CommandList className="max-h-60">
                                                    <CommandEmpty>No users found.</CommandEmpty>
                                                    <CommandGroup>
                                                        {filteredUsers.map((user) => {
                                                            const isSelected = selectedMemberIds.includes(user.id);
                                                            const fullName = user.full_name || `${user.first_name || ""} ${user.last_name || ""}`.trim();

                                                            return (
                                                                <CommandItem
                                                                    key={user.id}
                                                                    value={`${fullName} ${user.email}`}
                                                                    onSelect={() => handleMemberToggle(user.id)}
                                                                >
                                                                    <div className="flex items-center flex-1 gap-2">
                                                                        <Avatar className="h-6 w-6">
                                                                            <AvatarFallback className="text-xs">
                                                                                {getUserInitials(user)}
                                                                            </AvatarFallback>
                                                                        </Avatar>
                                                                        <div className="flex-1">
                                                                            <p className="text-sm font-medium">
                                                                                {fullName || user.email}
                                                                            </p>
                                                                            <p className="text-xs text-muted-foreground">
                                                                                {user.email}
                                                                            </p>
                                                                        </div>
                                                                        {isSelected && (
                                                                            <div className="h-4 w-4 rounded-full bg-primary" />
                                                                        )}
                                                                    </div>
                                                                </CommandItem>
                                                            );
                                                        })}
                                                    </CommandGroup>
                                                </CommandList>
                                            </Command>
                                        </PopoverContent>
                                    </Popover>

                                    {selectedUsers.length > 0 && (
                                        <div className="mt-2">
                                            <div className="flex flex-wrap gap-2">
                                                {selectedUsers.map(user => (
                                                    <Badge
                                                        key={user.id}
                                                        variant="outline"
                                                        className="flex items-center gap-1 py-1 text-xs"
                                                    >
                                                        <Avatar className="h-4 w-4">
                                                            <AvatarFallback className="text-[8px]">
                                                                {getUserInitials(user)}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        {user.full_name || `${user.first_name} ${user.last_name}`.trim()}
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-4 w-4 p-0 ml-1 hover:bg-transparent"
                                                            onClick={() => handleMemberToggle(user.id)}
                                                            disabled={isSubmitting}
                                                        >
                                                            <X className="h-3 w-3" />
                                                        </Button>
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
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
                            {isEditing ? "Save Changes" : "Create Project"}
                        </Button>
                    </CardFooter>
                </form>
            </Form>
        </Card>
    );
}