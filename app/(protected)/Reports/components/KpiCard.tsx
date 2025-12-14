// KpiCard.tsx
import React from 'react';
import { LucideIcon } from 'lucide-react';
import { getComparisonLabel } from '@/app/utils/getComparisonLabel';
import { formatCurrency } from '@/lib/utils/utils';
import { Card, CardContent } from '@/components/ui/card';

// Create a type that accepts both Lucide icons and custom icons
type IconType = LucideIcon | React.ComponentType<{ className?: string }>;

interface KpiCardProps {
  title: string;
  value: number | string;
  comparison?: number | null;
  icon: IconType;
  color: string;
}

export function KpiCard({ title, value, comparison, icon: Icon, color }: KpiCardProps) {
  const isPositive = comparison && comparison > 0;
  const isNegative = comparison && comparison < 0;
  
  // Format the display value based on title
  const displayValue = typeof value === 'number' 
    ? (title.includes('MTD Sales Growth') 
        ? `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
        : formatCurrency(value))
    : value;

  return (
    <Card className="hover:shadow-lg transition-shadow duration-200">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-600 dark:text-gray-300">{title}</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
              {displayValue}
            </p>
            {comparison !== null && comparison !== undefined && (
              <div className="mt-2">
                <span
                  className={`inline-flex items-center text-sm font-medium ${
                    isPositive ? 'text-green-600' : isNegative ? 'text-red-600' : 'text-gray-500'
                  }`}
                >
                  {getComparisonLabel(comparison)}
                </span>
              </div>
            )}
          </div>
          <div className={`p-3 rounded-lg bg-gray-50 dark:bg-gray-800 ${color}`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}