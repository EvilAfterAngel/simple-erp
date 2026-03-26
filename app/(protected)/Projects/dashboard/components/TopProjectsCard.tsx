// Projects/dashboard/components/TopProjectsCard.tsx
"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, Wallet, Users } from "lucide-react";
import { TopProject } from "@/app/(protected)/Projects/types/dashboard-types";
import { formatCurrency } from "@/lib/utils/utils";

interface TopProjectsCardProps {
    projects: TopProject[];
    loading?: boolean;
}

export function TopProjectsCard({ projects, loading = false }: TopProjectsCardProps) {
    if (loading) {
        return (
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <TrendingUp className="h-5 w-5" />
                        Top Performing Projects
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <div className="h-20 bg-muted animate-pulse rounded-lg" />
                        <div className="h-20 bg-muted animate-pulse rounded-lg" />
                        <div className="h-20 bg-muted animate-pulse rounded-lg" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Top Performing Projects
                </CardTitle>
                <CardDescription className="text-xs">
                    Ranked by current balance
                </CardDescription>
            </CardHeader>
            <CardContent>
                {projects.length > 0 ? (
                    <div className="space-y-4">
                        {projects.map((project) => (
                            <Link
                                key={project.id}
                                href={`/Projects/projects/${project.id}`}
                                className="block p-3 bg-muted/30 rounded-lg hover:bg-accent transition-colors"
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <div className="font-medium text-sm">{project.name}</div>
                                    <Badge variant={project.performance > 75 ? "default" : "secondary"} className="text-xs">
                                        {project.performance.toFixed(0)}%
                                    </Badge>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <Wallet className="h-3 w-3 text-muted-foreground" />
                                        <span className="font-mono">{formatCurrency(project.balance)}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Users className="h-3 w-3 text-muted-foreground" />
                                        <span>{project.members_count} members</span>
                                    </div>
                                </div>
                                <Progress value={project.performance} className="h-1 mt-2" />
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-8">
                        <p className="text-sm text-muted-foreground">No active projects found</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}