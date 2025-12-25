import React from 'react';
import { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';


interface NavButtonProps {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  href?: string;
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
  disabled?: boolean;
  active?: boolean;
}

export function NavButton({ 
  icon: Icon, 
  label, 
  onClick,
  href,
  variant = 'outline',
  size = 'default',
  className,
  disabled = false,
  active = false
}: NavButtonProps) {
  // If href is provided, render as an anchor
  if (href) {
    return (
      <a 
        href={href}
        className={cn(
          "inline-flex w-full",
          disabled && "pointer-events-none opacity-50"
        )}
      >
        <Button
          variant={variant}
          size={size}
          className={cn(
            "w-full justify-start hover:bg-accent hover:text-accent-foreground transition-all duration-200",
            active && "bg-accent text-accent-foreground",
            className
          )}
          disabled={disabled}
        >
          <Icon className="w-4 h-4 mr-3" />
          <span className="font-medium truncate">{label}</span>
        </Button>
      </a>
    );
  }

  // Otherwise render as a button
  return (
    <Button
      variant={variant}
      size={size}
      onClick={onClick}
      className={cn(
        "w-full justify-start hover:bg-accent hover:text-accent-foreground transition-all duration-200",
        active && "bg-accent text-accent-foreground",
        className
      )}
      disabled={disabled}
    >
      <Icon className="w-4 h-4 mr-3" />
      <span className="font-medium truncate">{label}</span>
    </Button>
  );
}