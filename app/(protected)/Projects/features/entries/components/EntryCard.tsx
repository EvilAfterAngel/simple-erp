// Projects/features/entries/components/EntryCard.tsx
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Calendar,
    TrendingUp,
    TrendingDown,
    Eye,
    MoreHorizontal,
    User,
    Wallet,
    FileText,
} from "lucide-react";
import { formatCurrency, formatDateTime } from "@/lib/utils/utils";

interface SimpleEntry {
    id: number;
    title: string;
    project_name: string;
    project_id: number;
    amount: number;
    entry_type: "INCOME" | "EXPENSE";
    created_by: string;
    created_at: string;
}

interface EntryCardProps {
    entry: SimpleEntry;
    index: number;
    startIndex: number;
    onView: (id: number) => void;
    can: (permission: string) => boolean;
}

export function EntryCard({ entry, index, startIndex, onView, can }: EntryCardProps) {
    const isIncome = entry.entry_type === "INCOME";

    return (
        <Card
            className="mb-3 cursor-pointer hover:bg-muted/50 transition-colors"
            onClick={() => onView(entry.id)}
        >
            <CardContent className="p-4">
                {/* Header with index and type */}
                <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-mono">
                            #{startIndex + index + 1}
                        </span>
                        <Badge
                            variant={isIncome ? "default" : "secondary"}
                            className={`flex items-center gap-1 text-xs ${isIncome ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                        >
                            {isIncome ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                            {entry.entry_type}
                        </Badge>
                    </div>

                    {/* Actions Dropdown */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onView(entry.id); }}>
                                <Eye className="mr-2 h-4 w-4" /> View Details
                            </DropdownMenuItem>
                            {can("view") && (
                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); window.open(`/Projects/projects/${entry.project_id}`, "_blank"); }}>
                                    <FileText className="mr-2 h-4 w-4" /> View Project
                                </DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Entry Info */}
                <div className="flex items-start gap-3 mb-3">
                    <div className={`h-10 w-10 rounded-full flex items-center justify-center flex-shrink-0 ${isIncome ? "bg-green-100" : "bg-red-100"}`}>
                        {isIncome ? <TrendingUp className="h-5 w-5 text-green-600" /> : <TrendingDown className="h-5 w-5 text-red-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-base truncate">{entry.title}</h3>
                        <p className="text-xs text-muted-foreground mt-1">
                            Project: {entry.project_name}
                        </p>
                    </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-3 mt-3 text-sm">
                    <div className="flex items-center gap-1 text-muted-foreground">
                        <User className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="truncate text-xs">{entry.created_by}</span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                        <Wallet className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className={`font-mono text-xs font-medium ${isIncome ? "text-green-600" : "text-red-600"}`}>
                            {isIncome ? "+" : "-"}{formatCurrency(entry.amount)}
                        </span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="text-xs">{formatDateTime(entry.created_at)}</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}