// Projects/features/requisitions/components/RequisitionTimeline.tsx
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { History, FileText, CheckCircle, XCircle, Send, User } from "lucide-react";
import { BudgetRequisition } from "../../../types/requisition-types";
import { formatDateTime, getUserInitials } from "@/lib/utils/utils";

interface RequisitionTimelineProps {
    requisition: BudgetRequisition;
}

export function RequisitionTimeline({ requisition }: RequisitionTimelineProps) {
    const events = [
        {
            status: "CREATED",
            date: requisition.created_at,
            user: requisition.requested_by,
            description: "Requisition created",
            icon: FileText,
            completed: true,
        },
        {
            status: "APPROVED",
            date: requisition.status === "APPROVED" || requisition.status === "DISBURSED" ? requisition.approved_at || requisition.created_at : null,
            user: requisition.approved_by,
            description: "Requisition approved",
            icon: CheckCircle,
            completed: requisition.status === "APPROVED" || requisition.status === "DISBURSED",
        },
        {
            status: "DISBURSED",
            date: requisition.status === "DISBURSED" ? requisition.approved_at || requisition.created_at : null,
            user: requisition.approved_by,
            description: "Funds disbursed",
            icon: Send,
            completed: requisition.status === "DISBURSED",
        },
        {
            status: "REJECTED",
            date: requisition.status === "REJECTED" ? requisition.created_at : null,
            user: requisition.approved_by,
            description: "Requisition rejected",
            icon: XCircle,
            completed: requisition.status === "REJECTED",
            isRejection: true,
        },
    ].filter(event => event.status !== "REJECTED" || requisition.status === "REJECTED");

    return (
        <Card>
            <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                    <History className="h-4 w-4 text-primary" />
                    Timeline
                </CardTitle>
                <CardDescription className="text-xs">Status history of this requisition</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2">
                <div className="relative">
                    {/* Vertical line */}
                    <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-border" />

                    <div className="space-y-4">
                        {events.map((event, index) => {
                            const Icon = event.icon;
                            const isLast = index === events.length - 1;

                            return (
                                <div key={index} className="relative flex gap-3">
                                    {/* Timeline dot */}
                                    <div className="relative z-10 mt-0.5">
                                        <div
                                            className={`w-4 h-4 rounded-full flex items-center justify-center
                                                ${event.completed
                                                    ? event.isRejection
                                                        ? "bg-red-100 text-red-600"
                                                        : "bg-green-100 text-green-600"
                                                    : "bg-muted text-muted-foreground"
                                                }`}
                                        >
                                            <Icon className="h-2.5 w-2.5" />
                                        </div>
                                    </div>

                                    {/* Content */}
                                    <div className="flex-1 pb-4">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span
                                                className={`text-sm font-medium
                                                    ${event.completed
                                                        ? event.isRejection
                                                            ? "text-red-600"
                                                            : "text-green-600"
                                                        : "text-muted-foreground"
                                                    }`}
                                            >
                                                {event.description}
                                            </span>
                                            {event.date && (
                                                <span className="text-xs text-muted-foreground">
                                                    {formatDateTime(event.date)}
                                                </span>
                                            )}
                                        </div>
                                        {event.user && (
                                            <div className="flex items-center gap-1 mt-1">
                                                <Avatar className="h-4 w-4">
                                                    <AvatarFallback className="text-[8px]">
                                                        {getUserInitials(event.user)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <span className="text-xs text-muted-foreground">
                                                    {event.user.full_name || event.user.email}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Rejection reason if applicable */}
                {requisition.status === "REJECTED" && requisition.rejection_reason && (
                    <div className="mt-4 p-3 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200">
                        <p className="text-xs font-medium text-red-700 dark:text-red-400 mb-1">Rejection Reason</p>
                        <p className="text-xs text-red-600 dark:text-red-300">{requisition.rejection_reason}</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}