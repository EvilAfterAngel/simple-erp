// payroll-management/core/components/StatsCard.tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
    title: string;
    value: string | number;
    icon: LucideIcon;
    description?: string;
    trend?: {
        value: number;
        positive: boolean;
    };
    color?: "blue" | "green" | "red" | "purple" | "amber" | "indigo";
}

const colorClasses: Record<string, string> = {
    blue: "bg-blue-100 text-blue-600",
    green: "bg-green-100 text-green-600",
    red: "bg-red-100 text-red-600",
    purple: "bg-purple-100 text-purple-600",
    amber: "bg-amber-100 text-amber-600",
    indigo: "bg-indigo-100 text-indigo-600"
};

export function StatsCard({ title, value, icon: Icon, description, trend, color = "blue" }: StatsCardProps) {
    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center justify-between">
                    <span>{title}</span>
                    <Icon className={`h-4 w-4 ${colorClasses[color]}`} />
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
                {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
                {trend && (
                    <p className={`text-xs flex items-center gap-1 mt-1 ${trend.positive ? "text-green-600" : "text-red-600"}`}>
                        {trend.positive ? "↑" : "↓"} {Math.abs(trend.value)}% from last month
                    </p>
                )}
            </CardContent>
        </Card>
    );
}