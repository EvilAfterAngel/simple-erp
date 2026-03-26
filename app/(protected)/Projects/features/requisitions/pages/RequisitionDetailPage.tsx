// Projects/features/requisitions/pages/RequisitionDetailPage.tsx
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

// Icons
import {
    Loader2,
    ArrowLeft,
    CheckCircle,
    Clock,
    Ban,
    Edit,
    Trash2,
    RefreshCw,
    Calendar,
    User,
    Wallet,
    FileText,
    Building,
    AlertCircle,
    Eye,
    Send,
    History,
    CheckCheck,
    XCircle,
    Copy,
    MessageSquare,
    Printer,
    Download,
} from "lucide-react";

// Components
import { StatusBadge } from "../../../core/components/StatusBadge";
import { RequisitionTimeline } from "../components/RequisitionTimeline";
import { RequisitionForm } from "../components/RequisitionForm";

// Actions
import {
    getRequisitionById,
    approveRequisition,
    rejectRequisition,
    disburseRequisition,
    updateRequisition,
} from "../../../actions/requisition-actions";
import { getProjects } from "../../../actions/project-actions";

// Types
import { BudgetRequisition, BudgetRequisitionCreatePayload } from "../../../types/requisition-types";

// Utils
import { formatCurrency, formatDateTime, getUserInitials } from "@/lib/utils/utils";
import { Project } from "../../../types/project-types";

export default function RequisitionDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { can } = useAuth();
    const id = parseInt(params.id as string);

    // State
    const [requisition, setRequisition] = useState<BudgetRequisition | null>(null);
    const [projects, setProjects] = useState<Array<{ id: number; name: string }>>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    // Edit mode state
    const [isEditing, setIsEditing] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Reject dialog state
    const [showRejectDialog, setShowRejectDialog] = useState(false);
    const [rejectReason, setRejectReason] = useState("");

    // Fetch projects for edit form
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

    // Fetch requisition
    const fetchRequisition = useCallback(async () => {
        if (isNaN(id)) {
            setError("Invalid requisition ID");
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const data = await getRequisitionById(id);
            setRequisition(data);
        } catch (err) {
            console.error("Failed to fetch requisition:", err);
            setError(err instanceof Error ? err.message : "Failed to fetch requisition");
            toast.error("Failed to load requisition details");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [id]);

    useEffect(() => {
        fetchRequisition();
        fetchProjects();
    }, [fetchRequisition, fetchProjects]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchRequisition();
    };

    const handleAction = async (action: "approve" | "disburse") => {
        if (!requisition) return;

        setActionLoading(true);
        try {
            switch (action) {
                case "approve":
                    await approveRequisition(requisition.id);
                    toast.success("Requisition approved successfully!");
                    break;
                case "disburse":
                    await disburseRequisition(requisition.id);
                    toast.success("Funds marked as disbursed!");
                    break;
            }
            await fetchRequisition();
        } catch (error) {
            toast.error(`Failed to ${action} requisition: ${error instanceof Error ? error.message : "Unknown error"}`);
        } finally {
            setActionLoading(false);
        }
    };

    const handleRejectConfirm = async () => {
        if (!requisition) return;

        setActionLoading(true);
        setShowRejectDialog(false);
        try {
            await rejectRequisition(requisition.id, rejectReason);
            toast.success("Requisition rejected");
            await fetchRequisition();
        } catch (error) {
            toast.error(`Failed to reject requisition: ${error instanceof Error ? error.message : "Unknown error"}`);
        } finally {
            setActionLoading(false);
            setRejectReason("");
        }
    };

    const handleEditSave = async (data: BudgetRequisitionCreatePayload) => {
        if (!requisition) return;

        setIsSubmitting(true);
        try {
            await updateRequisition(requisition.id, {
                title: data.title,
                requested_amount: data.requested_amount,
                justifications: data.justifications,
            });
            toast.success("Requisition updated successfully!");
            setIsEditing(false);
            await fetchRequisition();
        } catch (error) {
            toast.error(`Failed to update requisition: ${error instanceof Error ? error.message : "Unknown error"}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="w-full min-h-screen bg-background p-3 md:p-6">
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

    if (error || !requisition) {
        return (
            <div className="w-full min-h-screen bg-background p-3 md:p-6">
                <Button variant="ghost" size="sm" onClick={() => router.back()} className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
                <Card>
                    <CardContent className="pt-6 text-center py-12">
                        <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                        <h2 className="text-xl font-semibold mb-2">Error Loading Requisition</h2>
                        <p className="text-muted-foreground mb-4">{error || "Requisition not found"}</p>
                        <Button asChild>
                            <Link href="/Projects/requisitions">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Requisitions
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const projectName = typeof requisition.project === "object" ? (requisition.project as any).name : `Project #${requisition.project}`;
    const projectId = typeof requisition.project === "object" ? (requisition.project as any).id : requisition.project;
    const requestedAmount = typeof requisition.requested_amount === "string" ? parseFloat(requisition.requested_amount) : requisition.requested_amount;

    return (
        <div className="w-full min-h-screen bg-background">
            {/* Header */}
            <div className="bg-background border-b sticky top-0 z-10">
                <div className="px-3 md:px-6 py-3 md:py-4">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => router.back()}
                                className="rounded-full h-8 w-8 p-0"
                            >
                                <ArrowLeft className="h-4 w-4" />
                            </Button>
                            <div>
                                <h1 className="text-lg md:text-2xl font-bold tracking-tight flex items-center gap-2">
                                    Requisition Details
                                </h1>
                                <div className="flex items-center gap-2 mt-1">
                                    <StatusBadge status={requisition.status} type="requisition" />
                                    <span className="text-xs text-muted-foreground">
                                        #{requisition.id} • Created {formatDateTime(requisition.created_at)}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleRefresh}
                                disabled={refreshing}
                                className="rounded-full h-8 md:h-9 px-3 text-xs md:text-sm"
                            >
                                <RefreshCw className={`h-3.5 w-3.5 md:mr-2 ${refreshing ? "animate-spin" : ""}`} />
                                <span className="hidden md:inline">Refresh</span>
                            </Button>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-2 mt-2">
                        {!isEditing && requisition.status === "PENDING" && (
                            <>
                                {can("approve") && (
                                    <Button
                                        size="sm"
                                        onClick={() => handleAction("approve")}
                                        disabled={actionLoading}
                                        className="rounded-full h-8 px-3 text-xs bg-green-600 hover:bg-green-700"
                                    >
                                        {actionLoading ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <CheckCircle className="mr-1 h-3 w-3" />}
                                        Approve
                                    </Button>
                                )}
                                {can("reject") && (
                                    <Button
                                        size="sm"
                                        variant="destructive"
                                        onClick={() => setShowRejectDialog(true)}
                                        disabled={actionLoading}
                                        className="rounded-full h-8 px-3 text-xs"
                                    >
                                        <XCircle className="mr-1 h-3 w-3" />
                                        Reject
                                    </Button>
                                )}
                            </>
                        )}

                        {!isEditing && requisition.status === "APPROVED" && can("disburse") && (
                            <Button
                                size="sm"
                                onClick={() => handleAction("disburse")}
                                disabled={actionLoading}
                                className="rounded-full h-8 px-3 text-xs bg-blue-600 hover:bg-blue-700"
                            >
                                {actionLoading ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <CheckCheck className="mr-1 h-3 w-3" />}
                                Mark Disbursed
                            </Button>
                        )}

                        {!isEditing && requisition.status === "PENDING" && can("edit") && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setIsEditing(true)}
                                className="rounded-full h-8 px-3 text-xs"
                            >
                                <Edit className="mr-1 h-3 w-3" />
                                Edit
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="p-3 md:p-6">
                {isEditing ? (
                    // Edit Mode
                    <RequisitionForm
                        initialData={{
                            project_id: projectId,
                            title: requisition.title,
                            requested_amount: requestedAmount,
                            justifications: requisition.justifications,
                        }}
                        projects={projects}
                        isSubmitting={isSubmitting}
                        onSubmit={handleEditSave}
                        onCancel={() => setIsEditing(false)}
                        isEditing={true}
                    />
                ) : (
                    // View Mode
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        {/* Left column - Main details */}
                        <div className="lg:col-span-2 space-y-4">
                            {/* Summary Card */}
                            <Card>
                                <CardHeader className="p-4 pb-2">
                                    <CardTitle className="text-base flex items-center gap-2">
                                        <FileText className="h-4 w-4 text-primary" />
                                        Requisition Summary
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-4 pt-2">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-xs text-muted-foreground mb-1">Title</p>
                                            <p className="text-sm font-medium">{requisition.title}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-muted-foreground mb-1">Requested Amount</p>
                                            <p className="text-lg font-bold font-mono text-primary">
                                                {formatCurrency(requestedAmount)}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-muted-foreground mb-1">Project</p>
                                            <Link
                                                href={`/Projects/projects/${projectId}`}
                                                className="text-sm font-medium hover:underline flex items-center gap-1"
                                            >
                                                <Building className="h-3 w-3" />
                                                {projectName}
                                            </Link>
                                        </div>
                                        <div>
                                            <p className="text-xs text-muted-foreground mb-1">Requested By</p>
                                            <div className="flex items-center gap-2">
                                                <User className="h-3 w-3 text-muted-foreground" />
                                                <span className="text-sm">{requisition.requested_by.full_name}</span>
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-xs text-muted-foreground mb-1">Created</p>
                                            <div className="flex items-center gap-2">
                                                <Calendar className="h-3 w-3 text-muted-foreground" />
                                                <span className="text-sm">{formatDateTime(requisition.created_at)}</span>
                                            </div>
                                        </div>
                                        {requisition.approved_by && (
                                            <div>
                                                <p className="text-xs text-muted-foreground mb-1">Approved By</p>
                                                <div className="flex items-center gap-2">
                                                    <CheckCircle className="h-3 w-3 text-green-600" />
                                                    <span className="text-sm">{requisition.approved_by.full_name}</span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Justifications */}
                            <Card>
                                <CardHeader className="p-4 pb-2">
                                    <CardTitle className="text-base flex items-center gap-2">
                                        <FileText className="h-4 w-4 text-primary" />
                                        Justifications
                                    </CardTitle>
                                    <CardDescription className="text-xs">
                                        {requisition.justifications.length} item{requisition.justifications.length !== 1 ? "s" : ""}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="p-4 pt-2">
                                    <div className="space-y-3">
                                        {requisition.justifications.map((just, index) => (
                                            <div key={index} className="border rounded-lg p-3 bg-muted/30">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center">
                                                        <span className="text-xs font-medium text-primary">{index + 1}</span>
                                                    </div>
                                                    <span className="text-sm font-medium">{just.title}</span>
                                                </div>
                                                <p className="text-sm text-muted-foreground ml-7">
                                                    {just.content}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Right column - Timeline and actions */}
                        <div className="space-y-4">
                            {/* Timeline */}
                            <RequisitionTimeline requisition={requisition} />

                            {/* Quick Actions Card */}
                            <Card>
                                <CardHeader className="p-4 pb-2">
                                    <CardTitle className="text-base flex items-center gap-2">
                                        <Send className="h-4 w-4 text-primary" />
                                        Quick Actions
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-4 pt-2">
                                    <div className="space-y-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="w-full justify-start h-8 text-xs"
                                            onClick={() => router.push(`/Projects/projects/${projectId}`)}
                                        >
                                            <Building className="mr-2 h-3 w-3" />
                                            View Project
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="w-full justify-start h-8 text-xs"
                                            onClick={() => window.print()}
                                        >
                                            <Printer className="mr-2 h-3 w-3" />
                                            Print Details
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="w-full justify-start h-8 text-xs"
                                        >
                                            <Download className="mr-2 h-3 w-3" />
                                            Export PDF
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Metadata Card */}
                            <Card>
                                <CardHeader className="p-4 pb-2">
                                    <CardTitle className="text-base flex items-center gap-2">
                                        <History className="h-4 w-4 text-primary" />
                                        Details
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-4 pt-2">
                                    <dl className="space-y-2">
                                        <div className="flex justify-between">
                                            <dt className="text-xs text-muted-foreground">Requisition ID</dt>
                                            <dd className="text-xs font-mono">#{requisition.id}</dd>
                                        </div>
                                        <Separator />
                                        <div className="flex justify-between">
                                            <dt className="text-xs text-muted-foreground">Created</dt>
                                            <dd className="text-xs">{formatDateTime(requisition.created_at)}</dd>
                                        </div>
                                        <div className="flex justify-between">
                                            <dt className="text-xs text-muted-foreground">Justifications</dt>
                                            <dd className="text-xs">{requisition.justifications.length}</dd>
                                        </div>
                                        {requisition.approved_at && (
                                            <div className="flex justify-between">
                                                <dt className="text-xs text-muted-foreground">Approved At</dt>
                                                <dd className="text-xs">{formatDateTime(requisition.approved_at)}</dd>
                                            </div>
                                        )}
                                    </dl>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                )}
            </div>

            {/* Reject Dialog */}
            <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <XCircle className="h-4 w-4 text-destructive" />
                            Reject Requisition
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Are you sure you want to reject this requisition? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-3">
                        <Label htmlFor="reject-reason" className="text-xs">Reason for rejection (optional)</Label>
                        <Textarea
                            id="reject-reason"
                            placeholder="Provide a reason for rejection..."
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            className="mt-1 text-sm"
                            rows={3}
                        />
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowRejectDialog(false)} disabled={actionLoading} size="sm">
                            Cancel
                        </Button>
                        <Button
                            onClick={handleRejectConfirm}
                            className="bg-destructive hover:bg-destructive/90 h-8 text-xs"
                            disabled={actionLoading}
                        >
                            {actionLoading && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                            Reject Requisition
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}