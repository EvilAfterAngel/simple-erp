// Projects/core/components/ReportNavCard.tsx
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface ReportNavCardProps {
    title: string;
    description: string;
    icon: LucideIcon;
    onClick: () => void;
}

export function ReportNavCard({ title, description, icon: Icon, onClick }: ReportNavCardProps) {
    return (
        <Card
            className="cursor-pointer hover:shadow-md transition-all hover:scale-[1.02]"
            onClick={onClick}
        >
            <CardContent className="p-4">
                <div className="flex items-start gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary">
                        <Icon className="h-5 w-5" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-sm">{title}</h3>
                        <p className="text-xs text-muted-foreground">{description}</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}