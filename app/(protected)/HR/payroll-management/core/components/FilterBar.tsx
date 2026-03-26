// payroll-management/core/components/FilterBar.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Filter, X } from "lucide-react";

interface FilterOption {
    key: string;
    label: string;
    type: "text" | "select" | "date";
    options?: Array<{ value: string; label: string }>;
    placeholder?: string;
}

interface FilterBarProps {
    filters: Record<string, string>;
    filterOptions: FilterOption[];
    onFilterChange: (key: string, value: string) => void;
    onClearFilters: () => void;
    onSearch?: (query: string) => void;
    searchPlaceholder?: string;
    searchValue?: string;
    showSearch?: boolean;
    className?: string;
}

export function FilterBar({
    filters,
    filterOptions,
    onFilterChange,
    onClearFilters,
    onSearch,
    searchPlaceholder = "Search...",
    searchValue = "",
    showSearch = true,
    className = ""
}: FilterBarProps) {
    const [showFilters, setShowFilters] = useState(false);
    const hasActiveFilters = Object.values(filters).some(v => v && v !== "all");

    return (
        <Card className={`overflow-hidden ${className}`}>
            <CardContent className="p-3 md:p-4">
                <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                        {showSearch && onSearch && (
                            <div className="relative flex-1">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                                <Input
                                    placeholder={searchPlaceholder}
                                    value={searchValue}
                                    onChange={(e) => onSearch(e.target.value)}
                                    className="pl-8 h-8 md:h-10 text-sm"
                                />
                            </div>
                        )}

                        {filterOptions.length > 0 && (
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={() => setShowFilters(!showFilters)}
                                className={`h-8 w-8 md:h-10 md:w-10 ${showFilters ? "bg-primary/10" : ""}`}
                            >
                                <Filter className="h-3.5 w-3.5 md:h-4 md:w-4" />
                            </Button>
                        )}

                        {hasActiveFilters && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={onClearFilters}
                                className="h-8 px-2 text-xs"
                            >
                                <X className="h-3.5 w-3.5 md:mr-2" />
                                <span className="hidden md:inline">Clear</span>
                            </Button>
                        )}
                    </div>

                    {showFilters && filterOptions.length > 0 && (
                        <div className="space-y-3 pt-2 border-t">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                {filterOptions.map((option) => (
                                    <div key={option.key} className="space-y-1.5">
                                        <Label htmlFor={`filter-${option.key}`} className="text-xs">
                                            {option.label}
                                        </Label>
                                        {option.type === "select" ? (
                                            <Select
                                                value={filters[option.key] || "all"}
                                                onValueChange={(value) => onFilterChange(option.key, value)}
                                            >
                                                <SelectTrigger id={`filter-${option.key}`} className="h-8 text-sm">
                                                    <SelectValue placeholder={option.placeholder || `All ${option.label}`} />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="all">All</SelectItem>
                                                    {option.options?.map((opt) => (
                                                        <SelectItem key={opt.value} value={opt.value}>
                                                            {opt.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        ) : (
                                            <Input
                                                id={`filter-${option.key}`}
                                                type={option.type}
                                                value={filters[option.key] || ""}
                                                onChange={(e) => onFilterChange(option.key, e.target.value)}
                                                placeholder={option.placeholder || `Filter by ${option.label}`}
                                                className="h-8 text-sm"
                                            />
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}