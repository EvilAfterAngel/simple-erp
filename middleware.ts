// middleware.ts (FINAL, CORRECT VERSION)

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const publicRoutes = ['/login', '/', '/home', '/punch', '/unauthorized'];
const commonAuthRoutes = ['/user-profile'];

interface UiRule {
  group_name: string;
  department_name: string;
  route_patterns: string[];
}

const isPathAllowed = (path: string, patterns: string[]): boolean => {
  for (const pattern of patterns) {
    const regex = new RegExp('^' + pattern.replace(/\[.*?\]/g, '[^/]+') + '$');
    if (regex.test(path)) {
      return true;
    }
  }
  return false;
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get('accessToken')?.value;

  console.log(`[Middleware] Processing path: ${pathname}`);

  // 1. Base URL redirects
  if (pathname === '/Sale') return NextResponse.redirect(new URL('/Sale/dashboard', req.url));
  if (pathname === '/Inventory') return NextResponse.redirect(new URL('/Inventory/dashboard', req.url));
  // ... add other base redirects if needed

  // 2. Unauthenticated users
  if (!token) {
    return publicRoutes.includes(pathname)
      ? NextResponse.next()
      : NextResponse.redirect(new URL('/login', req.url));
  }

  // 3. Authenticated users on public routes
  if (publicRoutes.includes(pathname)) {
    if (pathname === '/login') return NextResponse.redirect(new URL('/', req.url));
    return NextResponse.next();
  }

  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    
    // --- THIS IS THE KEY CHANGE ---
    // The middleware now makes BOTH API calls, just like the AuthContext.
    const [userResponse, rulesResponse] = await Promise.all([
      fetch(`${apiUrl}/auth/me/`, { headers: { 'Authorization': `Bearer ${token}` } }),
      fetch(`${apiUrl}/ui/ui-rules/`, { headers: { 'Authorization': `Bearer ${token}` } })
    ]);

    if (!userResponse.ok || !rulesResponse.ok) {
      throw new Error('Failed to fetch user data or UI rules');
    }

    const userData = await userResponse.json();
    const allRulesData = await rulesResponse.json();
    const allRules: UiRule[] = allRulesData.results || [];

    // 4a. Superusers get full access
    if (userData.is_superuser) {
      console.log('[Middleware] Access granted: Superuser');
      return NextResponse.next();
    }
    
    // 4b. All users get common auth routes
    if (commonAuthRoutes.some(route => pathname.startsWith(route))) {
      console.log('[Middleware] Access granted: Common authenticated route');
      return NextResponse.next();
    }

    // 4c. Derive the user's specific allowed routes
    const userDepartment = userData.department?.department_name;
    const firstGroup = userData.groups?.[0];
    const userGroup = (typeof firstGroup === 'object' && firstGroup !== null) ? firstGroup.name : undefined;

    const matchingRule = allRules.find(
      (rule) => rule.department_name === userDepartment && rule.group_name === userGroup
    );

    const allowedRoutes = matchingRule ? matchingRule.route_patterns : [];

    // 4d. Final check: Is the requested path in their derived list?
    if (isPathAllowed(pathname, allowedRoutes)) {
      console.log(`[Middleware] Access granted: Path matched user's UI rules.`);
      return NextResponse.next();
    }

    // 4e. If nothing matches, deny access.
    console.warn(`[Middleware] Access DENIED for user ${userData.email} to path ${pathname}.`);
    return NextResponse.redirect(new URL('/unauthorized', req.url));

  } catch (error) {
    console.error('[Middleware] Error:', error);
    const response = NextResponse.redirect(new URL('/login', req.url));
    response.cookies.delete('accessToken');
    response.cookies.delete('refreshToken');
    return response;
  }
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};