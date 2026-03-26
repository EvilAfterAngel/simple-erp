// app/(protected)/Accounts/features/audits/pages/AuditDetailPage.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
    Loader2,
    ArrowLeft,
    Package,
    FileJson,
    User,
    Clock,
    Database,
    Info,
    CheckCircle2,
    AlertCircle,
    XCircle,
    Edit,
    Trash2,
    PlusCircle,
    RefreshCw
} from "lucide-react";

// Types
import { AccountAudit } from "../../types/account-types";

// Actions
import { getAccountAudit } from "../../actions/account-actions";

interface AuditDetailPageProps {
    id: string;
}

const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-BD", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    });
};

const formatDateRelative = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return `${diffInSeconds} seconds ago`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
    return formatDateTime(dateString);
};

const getActionDetails = (action: string) => {
    const actions: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: any; color: string }> = {
        created: {
            label: "Created",
            variant: "default",
            icon: PlusCircle,
            color: "text-green-600 bg-green-50 dark:bg-green-950/20"
        },
        updated: {
            label: "Updated",
            variant: "secondary",
            icon: Edit,
            color: "text-blue-600 bg-blue-50 dark:bg-blue-950/20"
        },
        deleted: {
            label: "Deleted",
            variant: "destructive",
            icon: Trash2,
            color: "text-red-600 bg-red-50 dark:bg-red-950/20"
        },
        status_changed: {
            label: "Status Changed",
            variant: "outline",
            icon: RefreshCw,
            color: "text-orange-600 bg-orange-50 dark:bg-orange-950/20"
        }
    };
    return actions[action] || {
        label: action.replace(/_/g, " "),
        variant: "secondary",
        icon: Info,
        color: "text-gray-600 bg-gray-50 dark:bg-gray-950/20"
    };
};

const formatObjectDetails = (details: any): string => {
    if (!details) return "No object details available";
    if (typeof details === "string") return details;

    // Filter out metadata fields for cleaner display
    const filtered = Object.fromEntries(
        Object.entries(details).filter(([key]) =>
            !['created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by'].includes(key)
        )
    );
    return JSON.stringify(filtered, null, 2);
};

export default function AuditDetailPage({ id }: AuditDetailPageProps) {
    const router = useRouter();
    const { can } = useAuth();
    const [audit, setAudit] = useState<AccountAudit | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<"object" | "changes">("object");

    const canView = can("view_accountaudit");

    useEffect(() => {
        const fetchAudit = async () => {
            if (!canView) {
                setError("You don't have permission to view this audit record");
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            try {
                const data = await getAccountAudit(parseInt(id));
                setAudit(data);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to load audit record");
            } finally {
                setIsLoading(false);
            }
        };
        fetchAudit();
    }, [id, canView]);

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="text-muted-foreground">Loading audit details...</p>
            </div>
        );
    }

    if (error || !audit) {
        return (
            <div className="text-center py-12">
                <Alert variant="destructive" className="max-w-md mx-auto">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error || "Audit record not found"}</AlertDescription>
                </Alert>
                <Button variant="outline" className="mt-6" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                </Button>
            </div>
        );
    }

    const actionDetails = getActionDetails(audit.action);
    const ActionIcon = actionDetails.icon;

    return (
        <div className="w-full max-w-5xl mx-auto space-y-6">
            {/* Header with Back Button */}
            <div className="flex items-center justify-between">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.back()}
                    className="hover:bg-transparent -ml-2"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Audit Trail
                </Button>
            </div>

            {/* Main Card */}
            <Card className="overflow-hidden">
                {/* Header with Action Badge */}
                <CardHeader className={`border-b ${actionDetails.color}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <ActionIcon className="h-5 w-5" />
                                <CardTitle className="text-2xl">Audit Record #{audit.id}</CardTitle>
                            </div>
                            <CardDescription className="text-sm">
                                Detailed view of this account audit entry
                            </CardDescription>
                        </div>
                        <Badge
                            variant={actionDetails.variant}
                            className="capitalize text-base py-1.5 px-4 font-semibold"
                        >
                            {actionDetails.label}
                        </Badge>
                    </div>
                </CardHeader>

                <CardContent className="pt-6">
                    {/* Metadata Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                        <div className="flex items-start gap-3">
                            <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Timestamp</p>
                                <p className="text-base font-semibold">{formatDateTime(audit.timestamp)}</p>
                                <p className="text-xs text-muted-foreground mt-1">{formatDateRelative(audit.timestamp)}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">User</p>
                                <p className="text-base font-semibold">{audit.user || "System"}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <Database className="h-5 w-5 text-muted-foreground mt-0.5" />
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Object Type</p>
                                <p className="text-base font-semibold capitalize">{audit.content_type_model}</p>
                            </div>
                        </div>
                    </div>

                    <Separator className="my-6" />

                    {/* Tabs for Details */}
                    <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
                        <TabsList className="grid w-full grid-cols-2 mb-6">
                            <TabsTrigger value="object" className="flex items-center gap-2">
                                <Package className="h-4 w-4" />
                                Object Details
                            </TabsTrigger>
                            <TabsTrigger value="changes" className="flex items-center gap-2">
                                <FileJson className="h-4 w-4" />
                                Change Details
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="object" className="mt-0">
                            <Card className="border">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <Package className="h-5 w-5 text-primary" />
                                        {audit.content_type_model} Details
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <ScrollArea className="h-[500px] rounded-md border bg-muted/10">
                                        <div className="p-4">
                                            <pre className="text-sm font-mono whitespace-pre-wrap break-words">
                                                {formatObjectDetails(audit.content_object_details)}
                                            </pre>
                                        </div>
                                    </ScrollArea>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="changes" className="mt-0">
                            <Card className="border">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <FileJson className="h-5 w-5 text-primary" />
                                        Changes Log
                                    </CardTitle>
                                    <CardDescription>
                                        Detailed record of what changed in this operation
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {audit.changes ? (
                                        <ScrollArea className="h-[500px] rounded-md border bg-muted/10">
                                            <div className="p-4">
                                                <pre className="text-sm font-mono whitespace-pre-wrap break-words">
                                                    {JSON.stringify(audit.changes, null, 2)}
                                                </pre>
                                            </div>
                                        </ScrollArea>
                                    ) : (
                                        <div className="flex flex-col items-center justify-center py-12 text-center">
                                            <CheckCircle2 className="h-12 w-12 text-muted-foreground mb-4" />
                                            <p className="text-muted-foreground">No specific changes were logged for this action.</p>
                                            <p className="text-sm text-muted-foreground mt-2">
                                                This usually happens for actions that don't modify data directly.
                                            </p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>

                    {/* Quick Info Alert */}
                    <Alert className="mt-6 bg-muted/30 border-muted">
                        <Info className="h-4 w-4" />
                        <AlertTitle>Audit Information</AlertTitle>
                        <AlertDescription className="text-sm">
                            This audit record captures the {actionDetails.label.toLowerCase()} action performed on
                            <strong className="mx-1 capitalize">{audit.content_type_model}</strong>
                            by <strong className="mx-1">{audit.user || "System"}</strong>
                            on {formatDateTime(audit.timestamp)}.
                        </AlertDescription>
                    </Alert>
                </CardContent>
            </Card>
        </div>
    );
}