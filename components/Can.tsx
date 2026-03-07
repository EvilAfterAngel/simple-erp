'use client';

import { useAuth } from "@/context/AuthContext";
import { ReactNode } from "react";
import { ActionType } from "@/context/AuthContext";

interface CanProps {
  action: ActionType; // Now uses 'view', 'create', 'edit', 'delete', 'export'
  children: ReactNode;
  fallback?: ReactNode;
}

export const Can = ({ action, children, fallback = null }: CanProps) => {
  const { can } = useAuth();
  return can(action) ? <>{children}</> : <>{fallback}</>;
};