// components\auth\RouteGuard.tsx - Alternative Robust Version
"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { usePermissions } from "@/context/PermissionContext";

// Base routes that are always accessible
const PUBLIC_ROUTES = ["/", "/unauthorized", "/login", "/home"];

// Department to dashboard mapping
const DEPARTMENT_DASHBOARDS: Record<string, string> = {
  Administrator: "/",
  Sale: "/Sale/dashboard",
  Inventory: "/Inventory/dashboard",
  HR: "/HR/dashboard",
  Accountant: "/Accounts/dashboard",
};

// Define status types, initializing to a state that forces the loading UI initially.
type GuardStatus = "initial" | "loading" | "granted" | "redirecting";

export const RouteGuard = ({ children }: { children: React.ReactNode }) => {
  const { isLoading, hasAccess, isSuperuser, getAllowedRoutes } =
    usePermissions();
  const pathname = usePathname();
  const router = useRouter();

  // Initialize status to 'initial'. This will immediately transition to 'loading'
  // once the component mounts, ensuring the server output ('loading' state UI) matches.
  // Note: We use 'loading' in the rendering logic for the initial UI.
  const [status, setStatus] = useState<GuardStatus>("initial");

  const [mounted, setMounted] = useState(false);

  // 1. Set mounted flag after hydration
  useEffect(() => {
    // This runs immediately post-hydration.
    setMounted(true);
  }, []);

  // Function to determine user's primary department (kept for reference)
  const getPrimaryDepartment = useCallback(
    (allowedRoutes: string[]): string | null => {
      // ... (omitted for brevity, remains unchanged)
      const departmentPatterns = {
        HR: "/HR",
        Accountant: "/Accounts",
        Inventory: "/Inventory",
        Sale: "/Sale",
      };

      for (const [dept, pattern] of Object.entries(departmentPatterns)) {
        if (allowedRoutes.some((route) => route.startsWith(pattern))) {
          return dept;
        }
      }

      if (allowedRoutes.includes("/*") || allowedRoutes.includes("*")) {
        return "Administrator Admin";
      }

      return null;
    },
    []
  );

  // Determine redirect path (kept for reference)
  const getRedirectPath = useCallback((department: string | null): string => {
    // ... (omitted for brevity, remains unchanged)
    if (department && department in DEPARTMENT_DASHBOARDS) {
      return DEPARTMENT_DASHBOARDS[department];
    }
    return "/unauthorized";
  }, []);

  // 2. Check access permissions (Synchronous status update only)
  const checkAccess = useCallback(() => {
    if (isLoading) {
      // If permissions are still loading from the context, stay in loading state.
      setStatus("loading");
      return;
    }

    // Permissions resolved (isLoading === false)
    if (
      PUBLIC_ROUTES.includes(pathname) ||
      isSuperuser ||
      hasAccess(pathname)
    ) {
      setStatus("granted");
      return;
    }

    // No access, trigger redirection UI
    setStatus("redirecting");
  }, [isLoading, pathname, isSuperuser, hasAccess]);

  // 3. Effect to trigger the access check once mounted and context state changes
  useEffect(() => {
    // The check logic runs only after mounting, or if the status is currently 'initial'.
    if (mounted || status === "initial") {
      // If status is 'initial', we immediately start checking.
      // If mounted is true, we run the primary check.
      checkAccess();
    }
  }, [checkAccess, mounted, status]);

  // 4. Effect to handle the actual redirection asynchronously after a delay (Unchanged)
  useEffect(() => {
    if (status === "redirecting") {
      const allowedRoutes = getAllowedRoutes();
      const primaryDepartment = getPrimaryDepartment(allowedRoutes);
      const redirectPath = getRedirectPath(primaryDepartment);

      const targetPath =
        pathname !== redirectPath ? redirectPath : "/unauthorized";

      const timer = setTimeout(() => {
        router.replace(targetPath);
      }, 1500);

      return () => clearTimeout(timer);
    }
  }, [
    status,
    pathname,
    router,
    getAllowedRoutes,
    getPrimaryDepartment,
    getRedirectPath,
  ]);

  // --- Rendering Logic ---

  // Renders the Loading UI if status is 'initial' OR 'loading'.
  // This ensures the SSR-rendered 'loading' UI persists until client logic determines
  // the final access state after hydration.
  if (status === "initial" || status === "loading") {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background z-50">
        <div className="text-center">
          <div className="text-lg font-medium">Loading Permissions...</div>
          <div className="text-sm mt-2">
            Checking access rights...
          </div>
        </div>
      </div>
    );
  }

  // Redirecting state (UI displayed while the redirect timeout is running)
  if (status === "redirecting") {
    const allowedRoutes = getAllowedRoutes();
    const primaryDepartment = getPrimaryDepartment(allowedRoutes);
    const redirectPath = getRedirectPath(primaryDepartment);

    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background z-50">
        <div className="text-center max-w-md">
          <div className="text-lg font-medium mb-2">Access Restricted</div>
          <div className="text-sm mb-4">
            You don't have permission to access this page.
          </div>
          <div className="text-xs mb-4">
            Path: <code className="bg-muted px-2 py-1 rounded">{pathname}</code>
          </div>
          <div className="text-sm">
            Redirecting to your dashboard in 1.5 seconds...
          </div>
          <div className="mt-6">
            <button
              onClick={() => router.push(redirectPath)}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
            >
              Go to Dashboard Now
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Access granted
  return <>{children}</>;
};
