// Projects/features/entries/pages/EntriesPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDebounce } from "use-debounce";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

// Icons
import {
    Calendar,
    TrendingUp,
    TrendingDown,
    Eye,
    Filter,
    Loader2,
    MoreHorizontal,
    Plus,
    RefreshCw,
    Search,
    User,
    Wallet,
    X,
    AlertCircle,
    ArrowLeft,
    List,
    Grid,
    FileText,
} from "lucide-react";

// Components
import { EntryCard } from "../components/EntryCard";
import { EntryForm } from "../components/EntryForm";
import { EntryFilters } from "../components/EntryFilters";
import { StatusBadge } from "../../../core/components/StatusBadge";

// Actions
import { getEntries, createEntry } from "../../../actions/entry-actions";
import { getProjects } from "../../../actions/project-actions";

// Types
import { ProjectEntry, ProjectEntryCreatePayload } from "../../../types/entry-types";
import { formatCurrency, formatDateTime } from "@/lib/utils/utils";

const ITEMS_PER_PAGE = 10;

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

export default function EntriesPage() {
    const router = useRouter();
    const { can, loading: authLoading } = useAuth();

    // View mode state
    const [viewMode, setViewMode] = useState<"grid" | "list">("list");
    const [isMobile, setIsMobile] = useState(false);

    // State
    const [entries, setEntries] = useState<SimpleEntry[]>([]);
    const [projects, setProjects] = useState<Array<{ id: number; name: string }>>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [searchQuery, setSearchQuery] = useState("");
    const [typeFilter, setTypeFilter] = useState<string>("all");
    const [projectFilter, setProjectFilter] = useState<string>("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageLoading, setPageLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [debouncedSearchQuery] = useDebounce(searchQuery, 500);

    // Form state
    const [showForm, setShowForm] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Summary stats
    const [summary, setSummary] = useState({
        totalIncome: 0,
        totalExpenses: 0,
        netBalance: 0,
    });

    // Detect mobile
    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };
        checkMobile();
        window.addEventListener("resize", checkMobile);
        return () => window.removeEventListener("resize", checkMobile);
    }, []);

    const mapApiToSimpleEntry = (entry: ProjectEntry): SimpleEntry => {
        const projectName = typeof entry.project === "object" ? (entry.project as any).name : `Project #${entry.project}`;
        const projectId = typeof entry.project === "object" ? (entry.project as any).id : entry.project;
        const createdBy = entry.created_by?.full_name || entry.created_by?.email || "Unknown";

        return {
            id: entry.id,
            title: entry.title,
            project_name: projectName,
            project_id: projectId,
            amount: typeof entry.amount === "string" ? parseFloat(entry.amount) : entry.amount,
            entry_type: entry.entry_type as "INCOME" | "EXPENSE",
            created_by: createdBy,
            created_at: entry.created_at,
        };
    };

    const fetchProjects = useCallback(async () => {
        try {
            const params = new URLSearchParams({ page_size: "100" });
            const response = await getProjects(params);

            // Handle both response formats
            let projectsList: Project[] = [];
            if (response && 'results' in response && Array.isArray(response.results)) {
                projectsList = response.results;
            } else if (Array.isArray(response)) {
                projectsList = response;
            }

            setProjects(projectsList.map((p: Project) => ({ id: p.id, name: p.name })));
        } catch (error) {
            console.error("Failed to load projects:", error);
        }
    }, []);

    const fetchEntries = useCallback(async () => {
        setPageLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            params.append("page", currentPage.toString());
            params.append("page_size", ITEMS_PER_PAGE.toString());

            if (debouncedSearchQuery) {
                params.append("search", debouncedSearchQuery);
            }

            if (typeFilter !== "all") {
                params.append("entry_type", typeFilter);
            }

            if (projectFilter !== "all") {
                params.append("project", projectFilter);
            }

            const { results, count } = await getEntries(params);
            setEntries(results.map(mapApiToSimpleEntry));
            setTotalCount(count);

            // Calculate summary for all entries (not just current page)
            const allParams = new URLSearchParams();
            if (typeFilter !== "all") allParams.append("entry_type", typeFilter);
            if (projectFilter !== "all") allParams.append("project", projectFilter);
            if (debouncedSearchQuery) allParams.append("search", debouncedSearchQuery);

            const { results: allEntries } = await getEntries(allParams);

            const totalIncome = allEntries
                .filter(e => e.entry_type === "INCOME")
                .reduce((sum, e) => sum + (typeof e.amount === "string" ? parseFloat(e.amount) : e.amount), 0);

            const totalExpenses = allEntries
                .filter(e => e.entry_type === "EXPENSE")
                .reduce((sum, e) => sum + (typeof e.amount === "string" ? parseFloat(e.amount) : e.amount), 0);

            setSummary({
                totalIncome,
                totalExpenses,
                netBalance: totalIncome - totalExpenses,
            });
        } catch (err) {
            console.error("Failed to fetch entries:", err);
            setError(err instanceof Error ? err.message : "Failed to fetch entries");
            toast.error("Failed to load entries");
        } finally {
            setPageLoading(false);
            setRefreshing(false);
        }
    }, [currentPage, debouncedSearchQuery, typeFilter, projectFilter]);

    useEffect(() => {
        if (!authLoading && can("view")) {
            fetchProjects();
            fetchEntries();
        }
    }, [fetchEntries, fetchProjects, authLoading, can]);

    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearchQuery, typeFilter, projectFilter]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchEntries();
    };

    const handleAddClick = () => {
        if (!can("add") && !can("create")) {
            toast.error("You don't have permission to create entries.");
            return;
        }
        setShowForm(true);
    };

    const handleFormSuccess = async (data: ProjectEntryCreatePayload) => {
        setIsSubmitting(true);
        try {
            await createEntry(data);
            toast.success("Entry recorded successfully!");
            setShowForm(false);
            fetchEntries();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            toast.error(`Failed to record entry: ${errorMessage}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleFormCancel = () => {
        setShowForm(false);
    };

    const clearFilters = () => {
        setSearchQuery("");
        setTypeFilter("all");
        setProjectFilter("all");
        setCurrentPage(1);
    };

    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

    const canView = can("view") || can("see");

    if (authLoading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!canView) {
        return (
            <div className="w-full max-w-4xl mx-auto mt-4 px-4">
                <Card className="border-destructive/50">
                    <CardContent className="flex flex-col items-center justify-center py-8 md:py-12">
                        <div className="p-3 bg-destructive/10 rounded-full mb-4">
                            <AlertCircle className="h-8 w-8 md:h-12 md:w-12 text-destructive" />
                        </div>
                        <h2 className="text-xl md:text-2xl font-bold text-destructive mb-2 text-center">Access Denied</h2>
                        <p className="text-muted-foreground mb-6 text-center text-sm md:text-base">
                            You do not have permission to view entries.
                        </p>
                        <Button asChild variant="outline" size={isMobile ? "default" : "sm"}>
                            <Link href="/Projects/dashboard">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Dashboard
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen bg-background">
            {/* Header */}
            <div className="bg-background border-b sticky top-0 z-10">
                <div className="px-3 md:px-6 py-3 md:py-4">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex-1 min-w-0">
                            <h1 className="text-lg md:text-2xl font-bold tracking-tight truncate flex items-center gap-2">
                                <FileText className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                                Project Entries
                            </h1>
                            <p className="text-xs md:text-sm text-muted-foreground truncate">
                                Track income and expenses across all projects
                            </p>
                        </div>
                        <Button variant="outline" size="sm" asChild className="ml-2 shrink-0">
                            <Link href="/Projects/dashboard">
                                <ArrowLeft className="h-4 w-4 md:mr-2" />
                                <span className="hidden md:inline">Back to Dashboard</span>
                            </Link>
                        </Button>
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={handleRefresh}
                            className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 md:mr-2 ${refreshing ? "animate-spin" : ""}`} />
                            <span className="hidden md:inline">Refresh</span>
                        </Button>

                        {/* View mode toggle for mobile */}
                        {isMobile && (
                            <div className="flex items-center border rounded-md">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className={`h-8 px-2 ${viewMode === "list" ? "bg-muted" : ""}`}
                                    onClick={() => setViewMode("list")}
                                >
                                    <List className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className={`h-8 px-2 ${viewMode === "grid" ? "bg-muted" : ""}`}
                                    onClick={() => setViewMode("grid")}
                                >
                                    <Grid className="h-4 w-4" />
                                </Button>
                            </div>
                        )}

                        {(can("add") || can("create")) && !showForm && (
                            <Button
                                size="sm"
                                onClick={handleAddClick}
                                className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm shadow-md ml-auto"
                            >
                                <Plus className="h-3.5 w-3.5 md:mr-2" />
                                <span className="hidden md:inline">New Entry</span>
                                <span className="md:hidden">New</span>
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="p-3 md:p-6 space-y-3 md:space-y-4">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">Total Income</p>
                                    <p className="text-2xl font-bold text-green-600">
                                        +{formatCurrency(summary.totalIncome)}
                                    </p>
                                </div>
                                <div className="p-3 bg-green-100 rounded-full">
                                    <TrendingUp className="h-5 w-5 text-green-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">Total Expenses</p>
                                    <p className="text-2xl font-bold text-red-600">
                                        -{formatCurrency(summary.totalExpenses)}
                                    </p>
                                </div>
                                <div className="p-3 bg-red-100 rounded-full">
                                    <TrendingDown className="h-5 w-5 text-red-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">Net Balance</p>
                                    <p className={`text-2xl font-bold ${summary.netBalance >= 0 ? "text-green-600" : "text-red-600"}`}>
                                        {formatCurrency(summary.netBalance)}
                                    </p>
                                </div>
                                <div className={`p-3 rounded-full ${summary.netBalance >= 0 ? "bg-green-100" : "bg-red-100"}`}>
                                    <Wallet className={`h-5 w-5 ${summary.netBalance >= 0 ? "text-green-600" : "text-red-600"}`} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Search and Filters */}
                <Card className="overflow-hidden">
                    <CardContent className="p-3 md:p-4">
                        <EntryFilters
                            searchQuery={searchQuery}
                            onSearchChange={setSearchQuery}
                            typeFilter={typeFilter}
                            onTypeChange={setTypeFilter}
                            projectFilter={projectFilter}
                            onProjectChange={setProjectFilter}
                            projects={projects}
                            showFilters={showFilters}
                            onToggleFilters={() => setShowFilters(!showFilters)}
                            onClearFilters={clearFilters}
                            disabled={showForm}
                        />
                    </CardContent>
                </Card>

                {/* Create Form */}
                {showForm && (can("add") || can("create")) && (
                    <EntryForm
                        projects={projects}
                        isSubmitting={isSubmitting}
                        onSubmit={handleFormSuccess}
                        onCancel={handleFormCancel}
                    />
                )}

                {/* Entries Display */}
                <Card>
                    <CardHeader className="p-4 pb-2">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-base font-semibold flex items-center gap-2">
                                <FileText className="h-4 w-4 text-primary" />
                                Transaction History
                                {totalCount > 0 && (
                                    <Badge variant="secondary" className="ml-1 text-xs">
                                        {totalCount}
                                    </Badge>
                                )}
                            </CardTitle>
                        </div>
                    </CardHeader>

                    <CardContent className="p-3 md:p-4">
                        {pageLoading && entries.length === 0 ? (
                            <div className="space-y-3">
                                {[1, 2, 3].map((i) => (
                                    <Card key={i} className="overflow-hidden">
                                        <CardContent className="p-3">
                                            <Skeleton className="h-4 w-3/4 mb-2" />
                                            <Skeleton className="h-3 w-1/2" />
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        ) : error ? (
                            <div className="text-center py-8">
                                <div className="flex justify-center mb-3">
                                    <div className="p-2 bg-destructive/10 rounded-full">
                                        <AlertCircle className="h-6 w-6 text-destructive" />
                                    </div>
                                </div>
                                <h3 className="text-base font-semibold mb-1">Error Loading Entries</h3>
                                <p className="text-xs text-muted-foreground mb-3">{error}</p>
                                <Button onClick={handleRefresh} size="sm" className="h-8 text-xs">
                                    Try Again
                                </Button>
                            </div>
                        ) : entries.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="flex justify-center mb-3">
                                    <div className="p-2 bg-primary/10 rounded-full">
                                        <FileText className="h-6 w-6 text-primary" />
                                    </div>
                                </div>
                                <h3 className="text-base font-semibold mb-1">No entries found</h3>
                                <p className="text-xs text-muted-foreground mb-3">
                                    {searchQuery || typeFilter !== "all" || projectFilter !== "all"
                                        ? "Try adjusting your filters"
                                        : "Get started by recording your first entry"}
                                </p>
                                {(can("add") || can("create")) && !searchQuery && typeFilter === "all" && projectFilter === "all" && (
                                    <Button onClick={handleAddClick} size="sm" className="h-8 text-xs">
                                        <Plus className="mr-1 h-3 w-3" />
                                        Create Entry
                                    </Button>
                                )}
                            </div>
                        ) : isMobile ? (
                            // Mobile view - Entry cards
                            <div className={viewMode === "grid" ? "grid grid-cols-1 gap-3" : "space-y-3"}>
                                {entries.map((entry, index) => (
                                    <EntryCard
                                        key={entry.id}
                                        entry={entry}
                                        index={index}
                                        startIndex={startIndex}
                                        onView={(id) => router.push(`/Projects/entries/${id}`)}
                                        can={can}
                                    />
                                ))}
                            </div>
                        ) : (
                            // Desktop view - Table
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-12">#</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Title</TableHead>
                                            <TableHead>Project</TableHead>
                                            <TableHead className="text-right">Amount</TableHead>
                                            <TableHead className="hidden md:table-cell">Created By</TableHead>
                                            <TableHead className="hidden lg:table-cell">Date</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {entries.map((entry, index) => {
                                            const isIncome = entry.entry_type === "INCOME";
                                            return (
                                                <TableRow
                                                    key={entry.id}
                                                    className="cursor-pointer hover:bg-muted/50"
                                                    onClick={() => router.push(`/Projects/entries/${entry.id}`)}
                                                >
                                                    <TableCell className="font-medium text-sm">
                                                        {startIndex + index + 1}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            variant={isIncome ? "default" : "secondary"}
                                                            className={`flex items-center gap-1 text-xs ${isIncome ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                                                        >
                                                            {isIncome ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                                            {entry.entry_type}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="font-medium text-sm">{entry.title}</div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Link
                                                            href={`/Projects/projects/${entry.project_id}`}
                                                            className="text-sm hover:underline"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            {entry.project_name}
                                                        </Link>
                                                    </TableCell>
                                                    <TableCell className={`text-right font-mono text-sm font-medium ${isIncome ? "text-green-600" : "text-red-600"}`}>
                                                        {isIncome ? "+" : "-"}{formatCurrency(entry.amount)}
                                                    </TableCell>
                                                    <TableCell className="hidden md:table-cell">
                                                        <div className="flex items-center gap-1 text-sm">
                                                            <User className="h-3 w-3 text-muted-foreground" />
                                                            {entry.created_by}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="hidden lg:table-cell">
                                                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                                            <Calendar className="h-3 w-3" />
                                                            {formatDateTime(entry.created_at)}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                                    <MoreHorizontal className="h-4 w-4" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end">
                                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/Projects/entries/${entry.id}`); }}>
                                                                    <Eye className="mr-2 h-4 w-4" /> View Details
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/Projects/projects/${entry.project_id}`); }}>
                                                                    <FileText className="mr-2 h-4 w-4" /> View Project
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <CardFooter className="flex flex-col items-center justify-between border-t py-3 gap-3">
                            <div className="text-xs text-muted-foreground order-2 sm:order-1">
                                Showing {startIndex + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount.toLocaleString()}
                            </div>

                            <Pagination className="order-1 sm:order-2">
                                <PaginationContent className="flex flex-wrap justify-center gap-1">
                                    <PaginationItem>
                                        <PaginationPrevious
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                if (currentPage > 1) setCurrentPage(currentPage - 1);
                                            }}
                                            className={`h-8 w-8 p-0 ${currentPage === 1 ? "pointer-events-none opacity-50" : ""}`}
                                        />
                                    </PaginationItem>

                                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                        let pageNum = currentPage;
                                        if (totalPages <= 5) {
                                            pageNum = i + 1;
                                        } else if (currentPage <= 3) {
                                            pageNum = i + 1;
                                        } else if (currentPage >= totalPages - 2) {
                                            pageNum = totalPages - 4 + i;
                                        } else {
                                            pageNum = currentPage - 2 + i;
                                        }
                                        return (
                                            <PaginationItem key={pageNum}>
                                                <PaginationLink
                                                    href="#"
                                                    isActive={currentPage === pageNum}
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        setCurrentPage(pageNum);
                                                    }}
                                                    className="h-8 w-8 p-0 text-xs"
                                                >
                                                    {pageNum}
                                                </PaginationLink>
                                            </PaginationItem>
                                        );
                                    })}

                                    <PaginationItem>
                                        <PaginationNext
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                if (currentPage < totalPages) setCurrentPage(currentPage + 1);
                                            }}
                                            className={`h-8 w-8 p-0 ${currentPage === totalPages ? "pointer-events-none opacity-50" : ""}`}
                                        />
                                    </PaginationItem>
                                </PaginationContent>
                            </Pagination>
                        </CardFooter>
                    )}
                </Card>
            </div>
        </div>
    );
}

// Import missing dependencies
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Project } from "../../../types/project-types";
