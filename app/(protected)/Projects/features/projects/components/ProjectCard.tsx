// Projects/features/projects/components/ProjectCard.tsx
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Calendar,
    CheckCircle,
    Clock,
    Ban,
    Edit,
    Eye,
    MoreHorizontal,
    Trash2,
    User,
    Users,
    Wallet,
    FolderTree,
    Archive,
    Loader2,
    CheckCheck,
} from "lucide-react";

import { StatusBadge } from "../../../core/components/StatusBadge";
import { Project } from "../../../types/project-types";
import { formatCurrency } from "@/lib/utils/utils";

interface SimpleProject {
    id: string;
    name: string;
    description: string;
    status: Project["status"];
    creator: string;
    members: number;
    created_at: string;
    is_active: boolean;
    account_balance?: string;
    creator_id?: number;
}

interface ProjectCardProps {
    project: SimpleProject;
    index: number;
    startIndex: number;
    onView: (id: string) => void;
    onEdit: (id: string) => void;
    onApprove: (id: string) => void;
    onEnd: (id: string) => void;
    onRestore: (id: string) => void;
    onDelete: (project: SimpleProject) => void;
    approvingId: string | null;
    endingId: string | null;
    restoringId: string | null;
    isDeleting: boolean;
    can: (permission: string) => boolean;
}

export function ProjectCard({
    project,
    index,
    startIndex,
    onView,
    onEdit,
    onApprove,
    onEnd,
    onRestore,
    onDelete,
    approvingId,
    endingId,
    restoringId,
    isDeleting,
    can,
}: ProjectCardProps) {
    const isActionLoading =
        approvingId === project.id ||
        endingId === project.id ||
        restoringId === project.id;

    return (
        <Card
            className={`mb-3 cursor-pointer hover:bg-muted/50 transition-colors ${!project.is_active ? "opacity-70" : ""}`}
            onClick={() => onView(project.id)}
        >
            <CardContent className="p-4">
                {/* Header with index and actions */}
                <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-mono">
                            #{startIndex + index + 1}
                        </span>
                        <StatusBadge status={project.status} type="project" />
                    </div>

                    {/* Actions Dropdown */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button
                                variant="ghost"
                                className="h-8 w-8 p-0"
                                disabled={isActionLoading}
                            >
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onView(project.id); }}>
                                <Eye className="mr-2 h-4 w-4" /> View Details
                            </DropdownMenuItem>

                            {(can("change") || can("edit")) && (project.status === "PENDING" || project.status === "APPROVED") && (
                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(project.id); }}>
                                    <Edit className="mr-2 h-4 w-4" /> Edit
                                </DropdownMenuItem>
                            )}

                            <DropdownMenuSeparator />

                            {(can("change") || can("approve")) && project.status === "PENDING" && !project.is_active && (
                                <DropdownMenuItem
                                    onClick={(e) => { e.stopPropagation(); onApprove(project.id); }}
                                    disabled={approvingId === project.id}
                                    className="text-green-600"
                                >
                                    {approvingId === project.id ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    ) : (
                                        <CheckCircle className="mr-2 h-4 w-4" />
                                    )}
                                    Approve
                                </DropdownMenuItem>
                            )}

                            {(can("change") || can("end")) && project.status === "APPROVED" && project.is_active && (
                                <DropdownMenuItem
                                    onClick={(e) => { e.stopPropagation(); onEnd(project.id); }}
                                    disabled={endingId === project.id}
                                    className="text-blue-600"
                                >
                                    {endingId === project.id ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    ) : (
                                        <CheckCheck className="mr-2 h-4 w-4" />
                                    )}
                                    End
                                </DropdownMenuItem>
                            )}

                            {(can("change") || can("restore")) && project.status === "DELETED" && (
                                <DropdownMenuItem
                                    onClick={(e) => { e.stopPropagation(); onRestore(project.id); }}
                                    disabled={restoringId === project.id}
                                    className="text-amber-600"
                                >
                                    {restoringId === project.id ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    ) : (
                                        <Archive className="mr-2 h-4 w-4" />
                                    )}
                                    Restore
                                </DropdownMenuItem>
                            )}

                            {can("delete") && project.status !== "DELETED" && project.status !== "COMPLETED" && (
                                <DropdownMenuItem
                                    className="text-red-600"
                                    onClick={(e) => { e.stopPropagation(); onDelete(project); }}
                                    disabled={isDeleting}
                                >
                                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                                </DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Project Info */}
                <div className="flex items-start gap-3 mb-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <FolderTree className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-base truncate">{project.name}</h3>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                            {project.description}
                        </p>
                    </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-3 mt-3 text-sm">
                    <div className="flex items-center gap-1 text-muted-foreground">
                        <User className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="truncate text-xs">{project.creator}</span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                        <Users className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="text-xs">{project.members} members</span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="text-xs">{project.created_at}</span>
                    </div>
                    <div className="flex items-center gap-1 font-mono">
                        <Wallet className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                        <span className="text-xs font-medium">
                            {formatCurrency(parseFloat(project.account_balance || "0"))}
                        </span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}