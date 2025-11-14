// middleware.ts

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const publicRoutes = ['/login', '/', '/home', '/unauthorized'];
const v1OnlyDepartments = ['Sales', 'Sale Support'];
const v2OnlyDepartments = ['Inventory', 'Inventory Support'];

// Helper function to check if a path is public
const isPublic = (path: string) => publicRoutes.includes(path);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get('accessToken')?.value;

  // 1. Handle special case for /v1 and /v2 roots
  if (pathname === '/v1') {
    return NextResponse.redirect(new URL('/Sale/dashboard', req.url));
  }
  if (pathname === '/v2') {
    return NextResponse.redirect(new URL('/Inventory/dashboard', req.url));
  }

  // 2. Handle unauthenticated users
  if (!token) {
    // Allow access to public routes, redirect all other requests to login
    return isPublic(pathname)
      ? NextResponse.next()
      : NextResponse.redirect(new URL('/login', req.url));
  }

  // --- From this point on, the user is authenticated (has a token) ---

  // 3. Handle authenticated users trying to access public routes
  if (isPublic(pathname)) {
    // If they are on the login page, redirect them away
    if (pathname === '/login') {
      return NextResponse.redirect(new URL('/', req.url));
    }
    // Otherwise, allow access to other public pages like /home
    return NextResponse.next();
  }

  // 4. Fetch user data and apply role-based access control for private routes
  try {
    const response = await fetch('http://127.0.0.1:8000/auth/me/', {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      // If token is invalid or API fails, treat as an error
      throw new Error('Failed to fetch user data');
    }

    const userData = await response.json();
    const userDepartment = userData.department?.department_name;
    const userGroups = userData.groups?.map((group: any) => group.name) || [];

    // Admins and Managers have access to everything
    const isAdmin = userGroups.includes('Admin') || userData.is_superuser;
    const isManager = userGroups.includes('Manager');
    if (isAdmin || isManager) {
      return NextResponse.next();
    }

    const isUser = userGroups.includes('User');
    const isV1User = v1OnlyDepartments.includes(userDepartment);
    const isV2User = v2OnlyDepartments.includes(userDepartment);

    // Handle users with specific department restrictions
    if (isV1User && isUser) {
      // User is from a v1-only department, only allowed in /Sale/*
      if (pathname.startsWith('/Sale/')) {
        return NextResponse.next(); // Allow access to /v1 routes
      } else {
        // Redirect any other attempt to their v1 dashboard.
        return NextResponse.redirect(new URL('/Sale/dashboard', req.url));
      }
    }

    if (isV2User && isUser) {
      // User is from a v2-only department, only allowed in /Inventory/*
      if (pathname.startsWith('/Inventory/')) {
        return NextResponse.next(); // Allow access to /v2 routes
      } else {
        // Redirect any other attempt to their v2 dashboard.
        return NextResponse.redirect(new URL('/Inventory/dashboard', req.url));
      }
    }

    // Handle regular users (isUser but not restricted to v1 or v2 only)
    if (isUser) {
      // Example Rule: Regular users can access v1 and v2 for now.
      // You can adjust this logic as needed.
      if (pathname.startsWith('/Sale/') || pathname.startsWith('/Inventory/')) {
        return NextResponse.next();
      }
      // Redirect them home if they try to access other versions like /v3, etc.
      return NextResponse.redirect(new URL('/', req.url));
    }

    // If a user has no recognizable role (Admin, Manager, User), deny access.
    return NextResponse.redirect(new URL('/unauthorized', req.url));

  } catch (error) {
    console.error('Middleware Error:', error);
    // If API call fails or token is invalid, log them out
    const response = NextResponse.redirect(new URL('/login', req.url));
    response.cookies.delete('accessToken');
    return response;
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};