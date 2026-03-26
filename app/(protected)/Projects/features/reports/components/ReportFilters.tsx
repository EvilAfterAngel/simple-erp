// Projects/features/reports/components/ReportFilters.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Filter, X } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface DateRange {
    from: Date;
    to: Date;
}

interface ReportFiltersProps {
    selectedBranch: string;
    onBranchChange: (value: string) => void;
    selectedProject: string;
    onProjectChange: (value: string) => void;
    projects: Array<{ id: number; name: string }>;
    dateRange: DateRange;
    onDateRangeChange: (range: DateRange) => void;
    disabled?: boolean;
}

export function ReportFilters({
    selectedBranch,
    onBranchChange,
    selectedProject,
    onProjectChange,
    projects,
    dateRange,
    onDateRangeChange,
    disabled = false,
}: ReportFiltersProps) {
    const hasActiveFilters = selectedBranch !== "all" || selectedProject !== "all";

    const handleClearFilters = () => {
        onBranchChange("all");
        onProjectChange("all");
    };

    return (
        <Card className="mb-6">
            <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                    <Filter className="h-4 w-4 text-primary" />
                    Report Filters
                </CardTitle>
                <CardDescription className="text-xs">
                    Filter reports by branch, project, or date range
                </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Branch Filter */}
                    <div className="space-y-1.5">
                        <Label className="text-xs">Branch</Label>
                        <Select value={selectedBranch} onValueChange={onBranchChange} disabled={disabled}>
                            <SelectTrigger className="h-8 text-sm">
                                <SelectValue placeholder="All Branches" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Branches</SelectItem>
                                {/* Branches would be populated from API */}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Project Filter */}
                    <div className="space-y-1.5">
                        <Label className="text-xs">Project</Label>
                        <Select value={selectedProject} onValueChange={onProjectChange} disabled={disabled}>
                            <SelectTrigger className="h-8 text-sm">
                                <SelectValue placeholder="All Projects" />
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

                    {/* Date Range */}
                    <div className="space-y-1.5">
                        <Label className="text-xs">Date Range</Label>
                        <div className="flex gap-2">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "h-8 text-sm font-normal flex-1",
                                            !dateRange.from && "text-muted-foreground"
                                        )}
                                        disabled={disabled}
                                    >
                                        <CalendarIcon className="mr-1 h-3 w-3" />
                                        {dateRange.from ? format(dateRange.from, "MMM d") : "Start"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        mode="single"
                                        selected={dateRange.from}
                                        onSelect={(date) => date && onDateRangeChange({ ...dateRange, from: date })}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                            <span className="text-xs self-center">to</span>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "h-8 text-sm font-normal flex-1",
                                            !dateRange.to && "text-muted-foreground"
                                        )}
                                        disabled={disabled}
                                    >
                                        <CalendarIcon className="mr-1 h-3 w-3" />
                                        {dateRange.to ? format(dateRange.to, "MMM d") : "End"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        mode="single"
                                        selected={dateRange.to}
                                        onSelect={(date) => date && onDateRangeChange({ ...dateRange, to: date })}
                                        disabled={dateRange.from ? { before: dateRange.from } : undefined}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    {/* Clear Filters Button */}
                    {hasActiveFilters && (
                        <div className="flex items-end">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleClearFilters}
                                disabled={disabled}
                                className="h-8 text-xs"
                            >
                                <X className="mr-1 h-3 w-3" />
                                Clear Filters
                            </Button>
                        </div>
                    )}
                </div>

                {/* Quick Date Range Buttons */}
                <div className="flex flex-wrap gap-2 mt-4">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            const today = new Date();
                            onDateRangeChange({ from: today, to: today });
                        }}
                        disabled={disabled}
                        className="h-7 text-xs"
                    >
                        Today
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            const today = new Date();
                            const lastWeek = new Date(today);
                            lastWeek.setDate(today.getDate() - 7);
                            onDateRangeChange({ from: lastWeek, to: today });
                        }}
                        disabled={disabled}
                        className="h-7 text-xs"
                    >
                        Last 7 Days
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            const today = new Date();
                            const lastMonth = new Date(today);
                            lastMonth.setMonth(today.getMonth() - 1);
                            onDateRangeChange({ from: lastMonth, to: today });
                        }}
                        disabled={disabled}
                        className="h-7 text-xs"
                    >
                        Last 30 Days
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            const today = new Date();
                            const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
                            onDateRangeChange({ from: firstDayOfMonth, to: today });
                        }}
                        disabled={disabled}
                        className="h-7 text-xs"
                    >
                        This Month
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

// Import missing dependencies
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";