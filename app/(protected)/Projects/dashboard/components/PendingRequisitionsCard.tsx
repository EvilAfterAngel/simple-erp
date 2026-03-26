// Projects/dashboard/components/PendingRequisitionsCard.tsx
"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle, ChevronRight } from "lucide-react";
import { BudgetRequisitionSummary } from "@/app/(protected)/Projects/types/dashboard-types";
import { formatCurrency } from "@/lib/utils/utils";

interface PendingRequisitionsCardProps {
    requisitions: BudgetRequisitionSummary[];
    onViewAll?: () => void;
    loading?: boolean;
}

export function PendingRequisitionsCard({ requisitions, onViewAll, loading = false }: PendingRequisitionsCardProps) {
    if (loading) {
        return (
            <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20">
                <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Clock className="h-5 w-5 text-amber-600" />
                        Pending Requisitions
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        <div className="h-16 bg-muted animate-pulse rounded-lg" />
                        <div className="h-16 bg-muted animate-pulse rounded-lg" />
                        <div className="h-16 bg-muted animate-pulse rounded-lg" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20">
            <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                    <Clock className="h-5 w-5 text-amber-600" />
                    Pending Requisitions
                    {requisitions.length > 0 && (
                        <Badge variant="destructive" className="ml-auto">
                            {requisitions.length} New
                        </Badge>
                    )}
                </CardTitle>
                <CardDescription className="text-xs">
                    Fund requests awaiting approval
                </CardDescription>
            </CardHeader>
            <CardContent>
                {requisitions.length > 0 ? (
                    <div className="space-y-3">
                        {requisitions.slice(0, 3).map((req) => (
                            <Link
                                key={req.id}
                                href={`/Projects/requisitions/${req.id}`}
                                className="block p-3 bg-background rounded-lg hover:bg-accent transition-colors"
                            >
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="font-medium text-sm">{req.title}</p>
                                        <p className="text-xs text-muted-foreground">{req.project_name}</p>
                                    </div>
                                    <Badge variant="outline" className="text-xs">
                                        {formatCurrency(req.requested_amount)}
                                    </Badge>
                                </div>
                                <div className="flex items-center justify-between mt-2 text-xs">
                                    <span>{req.requested_by}</span>
                                    <span className="text-muted-foreground">
                                        {new Date(req.created_at).toLocaleDateString()}
                                    </span>
                                </div>
                            </Link>
                        ))}

                        {requisitions.length > 3 && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="w-full text-xs"
                                onClick={onViewAll}
                            >
                                View {requisitions.length - 3} more
                                <ChevronRight className="h-3 w-3 ml-1" />
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="text-center py-4">
                        <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">No pending requisitions</p>
                    </div>
                )}
            </CardContent>
            <CardFooter className="pt-0">
                <Button variant="outline" size="sm" className="w-full" asChild>
                    <Link href="/Projects/requisitions">
                        View All Requisitions
                    </Link>
                </Button>
            </CardFooter>
        </Card>
    );
}