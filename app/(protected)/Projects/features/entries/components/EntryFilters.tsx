// Projects/features/entries/components/EntryFilters.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, X } from "lucide-react";
import { ENTRY_TYPE } from "../../../core/constants";

interface EntryFiltersProps {
    searchQuery: string;
    onSearchChange: (value: string) => void;
    typeFilter: string;
    onTypeChange: (value: string) => void;
    projectFilter: string;
    onProjectChange: (value: string) => void;
    projects: Array<{ id: number; name: string }>;
    showFilters: boolean;
    onToggleFilters: () => void;
    onClearFilters: () => void;
    disabled?: boolean;
}

export function EntryFilters({
    searchQuery,
    onSearchChange,
    typeFilter,
    onTypeChange,
    projectFilter,
    onProjectChange,
    projects,
    showFilters,
    onToggleFilters,
    onClearFilters,
    disabled = false,
}: EntryFiltersProps) {
    const hasActiveFilters = searchQuery !== "" || typeFilter !== "all" || projectFilter !== "all";

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
                <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                        placeholder="Search entries..."
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="pl-8 h-8 md:h-10 text-sm"
                        disabled={disabled}
                    />
                </div>
                <Button
                    variant="outline"
                    size="icon"
                    onClick={onToggleFilters}
                    className={`h-8 w-8 md:h-10 md:w-10 ${showFilters ? "bg-primary/10" : ""}`}
                    disabled={disabled}
                >
                    <Filter className="h-3.5 w-3.5 md:h-4 md:w-4" />
                </Button>
                {hasActiveFilters && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onClearFilters}
                        className="h-8 px-2 text-xs"
                        disabled={disabled}
                    >
                        <X className="h-3.5 w-3.5 md:mr-2" />
                        <span className="hidden md:inline">Clear</span>
                    </Button>
                )}
            </div>

            {showFilters && (
                <div className="space-y-3 pt-2 border-t">
                    <div className="space-y-1.5">
                        <Label htmlFor="type-filter" className="text-xs">Entry Type</Label>
                        <Select value={typeFilter} onValueChange={onTypeChange} disabled={disabled}>
                            <SelectTrigger id="type-filter" className="h-8 text-sm">
                                <SelectValue placeholder="Filter by type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Types</SelectItem>
                                <SelectItem value={ENTRY_TYPE.INCOME}>Income</SelectItem>
                                <SelectItem value={ENTRY_TYPE.EXPENSE}>Expense</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="project-filter" className="text-xs">Project</Label>
                        <Select value={projectFilter} onValueChange={onProjectChange} disabled={disabled}>
                            <SelectTrigger id="project-filter" className="h-8 text-sm">
                                <SelectValue placeholder="Filter by project" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Projects</SelectItem>
                                {projects.map((project) => (
                                    <SelectItem key={project.id} value={project.id.toString()}>
                                        {project.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            )}
        </div>
    );
}