// components\Can.tsx

'use client';

import { useAuth, ActionType } from "@/context/AuthContext";
import { ReactNode } from "react";

interface CanProps {
  /** 
   * Accepts 'view', 'delete', etc. (from ACTION_GROUP_MAP) 
   * OR a Django codename like 'add_invoice'
   */
  perform?: ActionType | string; 
  children: ReactNode;
  fallback?: ReactNode;
}

export const Can = ({ perform, children, fallback = null }: CanProps) => {
  const { can, loading } = useAuth();

  if (loading) return null; // Or a small spinner

  if (!perform) return <>{children}</>;

  // Use the 'can' function from AuthContext
  return can(perform) ? <>{children}</> : <>{fallback}</>;
};