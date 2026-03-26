// middleware.ts

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_ROUTES = ["/login", "/", "/home", "/punch", "/unauthorized"];
const COMMON_AUTH_ROUTES = ["/user-profile"];
const INTERNAL_API_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

interface UiRule {
  group_name: string;
  department_name: string;
  route_patterns: string[];
  name?: string; // Add optional name property
  id?: number; // Add optional id if needed
}

const isPathAllowed = (path: string, patterns: string[]): boolean => {
  // Normalize path by removing trailing slash
  const normalizedPath = path.replace(/\/$/, "");

  const isAllowed = patterns.some((pattern) => {
    // Normalize pattern by removing trailing slash
    const normalizedPattern = pattern.replace(/\/$/, "");

    const regexSource = normalizedPattern
      .replace(/[.+^${}()|[\]\\]/g, "\\$&") // Escape special chars
      .replace(/\*/g, ".*") // Convert * to .*
      .replace(/\\\[[^/]+\\\]/g, "[^/]+"); // Convert [id] to match path segments

    const regex = new RegExp(`^${regexSource}$`, "i");
    const matches = regex.test(normalizedPath);

    if (process.env.NODE_ENV === "development" && matches) {
      console.log(
        `[Middleware] Path allowed: ${normalizedPath} matches pattern ${normalizedPattern}`,
      );
    }

    return matches;
  });

  if (
    process.env.NODE_ENV === "development" &&
    patterns.length > 0 &&
    !isAllowed
  ) {
    console.log(`[Middleware] Path NOT allowed: ${normalizedPath}`, {
      patterns: patterns.map((p) => p.replace(/\/$/, "")),
    });
  }

  return isAllowed;
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("accessToken")?.value;

  // Debug logging in development
  if (process.env.NODE_ENV === "development") {
    console.log(`[Middleware] Processing: ${pathname}`);
  }

  // 1. Skip static files and internal Next.js requests
  if (
    pathname.startsWith("/_next") ||
    pathname.includes("/api/") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

  // 2. Handle Unauthenticated Users
  if (!token) {
    if (isPublicRoute) return NextResponse.next();
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // 3. Handle Authenticated Users visiting Login
  if (token && pathname === "/login") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // 4. Handle Module Redirects
  const moduleRedirects: Record<string, string> = {
    "/Sale": "/Sale/dashboard",
    "/Inventory": "/Inventory/dashboard",
    "/HR": "/HR/dashboard",
    "/Accounts": "/Accounts/dashboard",
  };

  if (moduleRedirects[pathname]) {
    if (process.env.NODE_ENV === "development") {
      console.log(
        `[Middleware] Redirecting ${pathname} to ${moduleRedirects[pathname]}`,
      );
    }
    return NextResponse.redirect(new URL(moduleRedirects[pathname], req.url));
  }

  try {
    const [userRes, rulesRes] = await Promise.all([
      fetch(`${INTERNAL_API_URL}/auth/me/`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }),
      fetch(`${INTERNAL_API_URL}/ui/ui-rules/`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }),
    ]);

    // 5. Handle Token Expiry (401)
    if (userRes.status === 401 || rulesRes.status === 401) {
      const response = NextResponse.redirect(new URL("/login", req.url));
      response.cookies.delete("accessToken");
      response.cookies.delete("refreshToken");
      return response;
    }

    if (!userRes.ok || !rulesRes.ok) {
      throw new Error(
        `API Error: User ${userRes.status}, Rules ${rulesRes.status}`,
      );
    }

    const userJson = await userRes.json();
    const rulesJson = await rulesRes.json();

    // Extract user from 'results' array as seen in your JSON
    const userData = userJson.results ? userJson.results[0] : userJson;

    if (!userData) {
      console.error("[Middleware] User object not found in API response");
      return NextResponse.redirect(new URL("/login", req.url));
    }

    const allRules: UiRule[] = rulesJson.results || rulesJson || [];

    // 6. Superuser Bypass ("God Mode")
    if (userData.is_superuser) {
      if (process.env.NODE_ENV === "development") {
        console.log(
          `[Middleware] Superuser ${userData.email} bypassing checks`,
        );
      }
      return NextResponse.next();
    }

    // 7. Common Routes Check
    if (COMMON_AUTH_ROUTES.some((route) => pathname.startsWith(route))) {
      if (process.env.NODE_ENV === "development") {
        console.log(`[Middleware] Common route ${pathname} allowed`);
      }
      return NextResponse.next();
    }

    // 8. Authorization Logic
    const userDept = userData.department?.department_name;
    const userGroups =
      userData.groups?.map((g: any) => (typeof g === "string" ? g : g.name)) ||
      [];

    if (process.env.NODE_ENV === "development") {
      console.log(
        `[Middleware] User: ${userData.email}, Dept: ${userDept}, Groups: ${userGroups}`,
      );
    }

    // Find if any UI rule matches this user's Department AND Group
    const matchingRule = allRules.find(
      (rule: UiRule) =>
        rule.department_name === userDept &&
        userGroups.includes(rule.group_name),
    );

    const allowedPatterns = matchingRule ? matchingRule.route_patterns : [];

    if (process.env.NODE_ENV === "development" && matchingRule) {
      // Use a safe way to log the rule info without accessing non-existent properties
      console.log(
        `[Middleware] Found matching rule for dept: ${matchingRule.department_name}, group: ${matchingRule.group_name}`,
      );
      console.log(
        `[Middleware] Allowed patterns count: ${allowedPatterns.length}`,
      );
      if (allowedPatterns.length > 0 && allowedPatterns.length <= 10) {
        console.log(`[Middleware] Allowed patterns:`, allowedPatterns);
      }
    }

    // Final Gatekeeper
    if (isPathAllowed(pathname, allowedPatterns)) {
      return NextResponse.next();
    }

    console.warn(
      `[Middleware] Blocked: ${userData.email} (${userDept}, ${userGroups}) tried ${pathname}`,
    );
    return NextResponse.redirect(new URL("/unauthorized", req.url));
  } catch (error) {
    console.error("[Middleware] Global Error:", error);
    return NextResponse.redirect(new URL("/login", req.url));
  }
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
