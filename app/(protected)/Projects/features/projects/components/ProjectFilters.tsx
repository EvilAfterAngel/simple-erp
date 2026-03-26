// Projects/features/projects/components/ProjectFilters.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, X } from "lucide-react";
import { PROJECT_STATUS } from "../../../core/constants";

interface ProjectFiltersProps {
    searchQuery: string;
    onSearchChange: (value: string) => void;
    statusFilter: string;
    onStatusChange: (value: string) => void;
    showFilters: boolean;
    onToggleFilters: () => void;
    onClearFilters: () => void;
    disabled?: boolean;
}

export function ProjectFilters({
    searchQuery,
    onSearchChange,
    statusFilter,
    onStatusChange,
    showFilters,
    onToggleFilters,
    onClearFilters,
    disabled = false,
}: ProjectFiltersProps) {
    const hasActiveFilters = searchQuery !== "" || statusFilter !== "all";

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
                <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                        placeholder="Search projects..."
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
                        <Label htmlFor="status-filter" className="text-xs">Status</Label>
                        <Select value={statusFilter} onValueChange={onStatusChange} disabled={disabled}>
                            <SelectTrigger id="status-filter" className="h-8 text-sm">
                                <SelectValue placeholder="Filter by status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value={PROJECT_STATUS.PENDING}>Pending</SelectItem>
                                <SelectItem value={PROJECT_STATUS.APPROVED}>Approved</SelectItem>
                                <SelectItem value={PROJECT_STATUS.COMPLETED}>Completed</SelectItem>
                                <SelectItem value={PROJECT_STATUS.DELETED}>Deleted</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            )}
        </div>
    );
}