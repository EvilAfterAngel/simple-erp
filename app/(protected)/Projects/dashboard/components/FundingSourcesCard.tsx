// Projects/dashboard/components/FundingSourcesCard.tsx
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Landmark, Shield } from "lucide-react";

interface CentralCash {
    id: number;
    name: string;
    location?: string;
    balance?: string;  // Keep for type compatibility but we won't display it
    is_active: boolean;
}

interface FundingSourcesCardProps {
    sources: CentralCash[];
    totalAvailable?: number;  // Make optional, we won't display it
    loading?: boolean;
}

export function FundingSourcesCard({ sources, loading = false }: FundingSourcesCardProps) {
    if (loading) {
        return (
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Landmark className="h-5 w-5 text-indigo-500" />
                        Funding Sources
                    </CardTitle>
                    <CardDescription className="text-xs">Available central cash accounts</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        <div className="h-16 bg-muted animate-pulse rounded-lg" />
                        <div className="h-16 bg-muted animate-pulse rounded-lg" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Landmark className="h-5 w-5 text-indigo-500" />
                        Funding Sources
                    </CardTitle>
                    <Badge variant="outline" className="ml-auto">
                        {sources.length} Account{sources.length !== 1 ? 's' : ''}
                    </Badge>
                </div>
                <CardDescription className="text-xs">
                    Central cash accounts available for project funding
                </CardDescription>
            </CardHeader>
            <CardContent>
                {sources.length > 0 ? (
                    <div className="space-y-3">
                        {sources.slice(0, 3).map((source) => (
                            <div
                                key={source.id}
                                className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                            >
                                <div>
                                    <p className="font-medium text-sm">{source.name}</p>
                                    <p className="text-xs text-muted-foreground">{source.location || "Main"}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Shield className="h-3 w-3 text-muted-foreground" />
                                    <span className="text-xs text-muted-foreground">Restricted</span>
                                </div>
                            </div>
                        ))}

                        {sources.length > 3 && (
                            <p className="text-xs text-muted-foreground text-center">
                                +{sources.length - 3} more funding sources
                            </p>
                        )}
                    </div>
                ) : (
                    <div className="text-center py-4">
                        <p className="text-sm text-muted-foreground">No funding sources available</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}