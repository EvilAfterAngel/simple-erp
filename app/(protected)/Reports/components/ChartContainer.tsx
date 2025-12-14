// components/ChartContainer.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import React from 'react';

interface ChartContainerProps {
  title: string;
  children: React.ReactNode;
  className?: string;
  height?: string;
  actions?: React.ReactNode;
  description?: string;
  isLoading?: boolean;
}

export function ChartContainer({ 
  title, 
  children, 
  className,
  height = "h-[280px]", // Standard height to match KPI cards
  actions,
  description,
  isLoading = false
}: ChartContainerProps) {
  return (
    <Card className={cn("h-full flex flex-col", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base font-semibold text-foreground">
              {title}
            </CardTitle>
            {description && (
              <p className="text-xs text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex items-center space-x-2">
              {actions}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-3 pt-0">
        <div className={cn("w-full", height, isLoading && "flex items-center justify-center")}>
          {isLoading ? (
            <div className="animate-pulse space-y-4 w-full">
              <div className="h-4 bg-muted rounded w-3/4"></div>
              <div className="h-full bg-muted rounded"></div>
            </div>
          ) : (
            <div className="h-full w-full">
              {children}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}