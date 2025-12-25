import React from 'react';
import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface AlertCardProps {
  icon: LucideIcon;
  title: string;
  count: number;
  subtext: string;
  variant: 'default' | 'destructive' | 'warning';
}

export function AlertCard({ icon: Icon, title, count, subtext, variant }: AlertCardProps) {
  // Using your theme CSS variables
  const getThemeClasses = () => {
    switch (variant) {
      case 'destructive':
        return {
          bg: 'bg-destructive/10 border-destructive/20',
          icon: 'text-destructive',
          text: 'text-destructive-foreground/90',
          badge: 'bg-destructive/20 text-destructive hover:bg-destructive/30'
        };
      case 'warning':
        return {
          bg: 'bg-yellow-100/50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800/30',
          icon: 'text-yellow-600 dark:text-yellow-500',
          text: 'text-yellow-800 dark:text-yellow-300',
          badge: 'bg-yellow-200 dark:bg-yellow-800 text-yellow-800 dark:text-yellow-300 hover:bg-yellow-300 dark:hover:bg-yellow-700'
        };
      default:
        return {
          bg: 'bg-primary/10 border-primary/20',
          icon: 'text-primary',
          text: 'text-primary-foreground/90',
          badge: 'bg-primary/20 text-primary hover:bg-primary/30'
        };
    }
  };

  const themeClasses = getThemeClasses();

  return (
    <Card className={`border transition-all duration-200 hover:shadow-sm hover:scale-[1.02] ${themeClasses.bg}`}>
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          <div className={`p-2 rounded-lg bg-background/80 ${themeClasses.icon}`}>
            <Icon className="w-4 h-4" />
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">{title}</h3>
              <Badge 
                variant="secondary" 
                className={`text-xs font-medium ${themeClasses.badge}`}
              >
                {count}
              </Badge>
            </div>
            <p className={`text-xs ${themeClasses.text}`}>{subtext}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}