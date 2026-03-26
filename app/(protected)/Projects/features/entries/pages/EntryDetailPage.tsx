// Projects/features/entries/pages/EntryDetailPage.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Icons
import {
    Loader2,
    ArrowLeft,
    TrendingUp,
    TrendingDown,
    Calendar,
    User,
    Wallet,
    FileText,
    Building,
    AlertCircle,
    Eye,
} from "lucide-react";

// Actions
import { getEntryById } from "../../../actions/entry-actions";

// Types
import { ProjectEntry } from "../../../types/entry-types";

// Utils
import { formatCurrency, formatDateTime, getUserInitials } from "@/lib/utils/utils";

export default function EntryDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { can } = useAuth();
    const id = parseInt(params.id as string);

    // State
    const [entry, setEntry] = useState<ProjectEntry | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchEntry = useCallback(async () => {
        if (isNaN(id)) {
            setError("Invalid entry ID");
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const data = await getEntryById(id);
            setEntry(data);
        } catch (err) {
            console.error("Failed to fetch entry:", err);
            setError(err instanceof Error ? err.message : "Failed to fetch entry");
            toast.error("Failed to load entry details");
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchEntry();
    }, [fetchEntry]);

    if (loading) {
        return (
            <div className="w-full max-w-4xl mx-auto p-3 md:p-6">
                <Button variant="ghost" size="sm" onClick={() => router.back()} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-48 mb-2" />
                        <Skeleton className="h-4 w-32" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-24 w-full" />
                        <div className="grid grid-cols-2 gap-4">
                            <Skeleton className="h-20 w-full" />
                            <Skeleton className="h-20 w-full" />
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (error || !entry) {
        return (
            <div className="w-full max-w-4xl mx-auto p-3 md:p-6">
                <Button variant="ghost" size="sm" onClick={() => router.back()} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
                <Card>
                    <CardContent className="pt-6 text-center py-12">
                        <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                        <h2 className="text-xl font-semibold mb-2">Entry Not Found</h2>
                        <p className="text-muted-foreground mb-4">{error || "The requested entry could not be found."}</p>
                        <div className="flex gap-3 justify-center">
                            <Button variant="outline" onClick={() => router.back()}>
                                Go Back
                            </Button>
                            <Button asChild>
                                <Link href="/Projects/entries">View All Entries</Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const isIncome = entry.entry_type === "INCOME";
    const projectName = typeof entry.project === "object" ? (entry.project as any).name : `Project #${entry.project}`;
    const projectId = typeof entry.project === "object" ? (entry.project as any).id : entry.project;
    const amount = typeof entry.amount === "string" ? parseFloat(entry.amount) : entry.amount;

    return (
        <div className="w-full max-w-4xl mx-auto p-3 md:p-6">
            <Button variant="ghost" size="sm" onClick={() => router.back()} className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
            </Button>

            <Card>
                <CardHeader>
                    <div className="flex items-start justify-between">
                        <div>
                            <CardTitle className="text-2xl">{entry.title}</CardTitle>
                            <CardDescription className="text-sm">
                                Created on {formatDateTime(entry.created_at)}
                            </CardDescription>
                        </div>
                        <Badge
                            variant="outline"
                            className={`flex items-center gap-1 text-base px-3 py-1 ${isIncome
                                    ? "bg-green-100 text-green-700 border-green-200"
                                    : "bg-red-100 text-red-700 border-red-200"
                                }`}
                        >
                            {isIncome ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                            {entry.entry_type}
                        </Badge>
                    </div>
                </CardHeader>

                <CardContent className="space-y-6">
                    {/* Amount Display */}
                    <div className={`p-6 rounded-lg ${isIncome ? "bg-green-50 dark:bg-green-950/20" : "bg-red-50 dark:bg-red-950/20"}`}>
                        <p className="text-sm text-muted-foreground mb-1">Amount</p>
                        <p className={`text-4xl font-bold font-mono ${isIncome ? "text-green-600" : "text-red-600"}`}>
                            {isIncome ? "+" : "-"}{formatCurrency(amount)}
                        </p>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <p className="text-sm text-muted-foreground flex items-center gap-2 mb-1">
                                <FileText className="h-4 w-4" />
                                Project
                            </p>
                            <Link
                                href={`/Projects/projects/${projectId}`}
                                className="text-lg font-medium hover:underline hover:text-primary"
                            >
                                {projectName}
                            </Link>
                        </div>

                        <div>
                            <p className="text-sm text-muted-foreground flex items-center gap-2 mb-1">
                                <User className="h-4 w-4" />
                                Created By
                            </p>
                            <p className="text-lg font-medium">{entry.created_by.full_name}</p>
                            <p className="text-sm text-muted-foreground">{entry.created_by.email}</p>
                        </div>

                        <div>
                            <p className="text-sm text-muted-foreground flex items-center gap-2 mb-1">
                                <Calendar className="h-4 w-4" />
                                Created At
                            </p>
                            <p className="text-lg font-medium">
                                {formatDateTime(entry.created_at)}
                            </p>
                        </div>

                        {entry.transaction && (
                            <div>
                                <p className="text-sm text-muted-foreground flex items-center gap-2 mb-1">
                                    <Wallet className="h-4 w-4" />
                                    Transaction ID
                                </p>
                                <p className="text-lg font-medium font-mono">#{entry.transaction}</p>
                            </div>
                        )}
                    </div>

                    {/* Notes Section */}
                    {entry.notes && entry.notes.length > 0 && (
                        <>
                            <Separator />
                            <div>
                                <h3 className="text-lg font-semibold mb-4">Notes</h3>
                                <div className="space-y-3">
                                    {entry.notes.map((note, index) => (
                                        <Card key={index} className="bg-muted/30">
                                            <CardContent className="p-4">
                                                <p className="font-medium text-sm mb-1">{note.title}</p>
                                                <p className="text-sm text-muted-foreground">{note.content}</p>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}