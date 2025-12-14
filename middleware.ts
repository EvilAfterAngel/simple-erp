// middleware.ts - Updated version

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const publicRoutes = ['/login', '/', '/home', '/unauthorized'];
// Routes that all authenticated users can access regardless of department
const commonAuthRoutes = ['/user-profile', '/user-profile/*'];

// Helper functions
const isPublic = (path: string) => publicRoutes.includes(path);
const isCommonAuthRoute = (path: string) => 
  commonAuthRoutes.some(route => path === route || path.startsWith(route + '/'));

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get('accessToken')?.value;

  console.log('Middleware processing path:', pathname);

  // 1. Handle redirects for the base department URLs
  if (pathname === '/Sale') {
    return NextResponse.redirect(new URL('/Sale/dashboard', req.url));
  }
  if (pathname === '/Inventory') {
    return NextResponse.redirect(new URL('/Inventory/dashboard', req.url));
  }
  if (pathname === '/HR') {
    return NextResponse.redirect(new URL('/HR/dashboard', req.url));
  }
  if (pathname === '/Accounts') {
    return NextResponse.redirect(new URL('/Accounts/dashboard', req.url));
  }

  // 2. Handle unauthenticated users
  if (!token) {
    return isPublic(pathname)
      ? NextResponse.next()
      : NextResponse.redirect(new URL('/login', req.url));
  }

  // 3. Handle authenticated users trying to access public routes
  if (isPublic(pathname)) {
    if (pathname === '/login') {
      return NextResponse.redirect(new URL('/', req.url));
    }
    return NextResponse.next();
  }

  // 4. Check if it's a common authenticated route (accessible to all logged-in users)
  if (isCommonAuthRoute(pathname)) {
    console.log('Common authenticated route - access granted');
    return NextResponse.next();
  }

  // 5. Fetch user data and apply role/department-based access control
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000';
    
    const response = await fetch(`${apiUrl}/auth/me/`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch user data');
    }

    const userData = await response.json();
    const userDepartment = userData.department?.department_name;
    const userGroups = userData.groups?.map((group: any) => group.name) || [];

    console.log('User department:', userDepartment);

    // Determine high-privilege access
    const isAdmin = userGroups.includes('Administrator Admin') || userData.is_superuser; 
    const isManager = userGroups.includes('Manager');
    const isAdministratorDept = userDepartment === 'Administrator';

    // 5a. Admins, Managers, and users from the Administrator department have full access
    if (isAdmin || isManager || isAdministratorDept) {
      console.log('User has full access (Admin/Manager/Administrator)');
      return NextResponse.next();
    }

    // 5b. Handle specific department access restrictions
    const DEPARTMENT_ROUTE_MAPPING: { [key: string]: string } = {
      "Administrator": "/*",
      "Sale": "/Sale",
      "Inventory": "/Inventory",
      "HR": "/HR",
      "Accountant": "/Accounts",
    };

    const routePrefix = DEPARTMENT_ROUTE_MAPPING[userDepartment];

    if (routePrefix) {
      console.log('User department mapped to route prefix:', routePrefix);
      
      // Check if user is accessing a route within their department's authorized prefix
      if (pathname.startsWith(routePrefix)) {
        console.log('Access granted: Route matches department prefix');
        return NextResponse.next();
      } else {
        // User is attempting to access a route outside their department
        console.log('Access denied: Route outside department prefix');
        
        let redirectPath: string;
        
        // Construct the appropriate dashboard redirect based on the department
        if (userDepartment === "Sale") {
          redirectPath = '/Sale/dashboard';
        } else if (userDepartment === "Inventory") {
          redirectPath = '/Inventory/dashboard';
        } else if (userDepartment === "HR") {
          redirectPath = '/HR/dashboard';
        } else if (userDepartment === "Accountant") {
          redirectPath = '/Accounts/dashboard';
        } else if (userDepartment === "Administrator") {
          redirectPath = '/';
        } else {
          redirectPath = '/unauthorized';
        }

        console.log('Redirecting to:', redirectPath);
        return NextResponse.redirect(new URL(redirectPath, req.url));
      }
    }

    // 5c. If user is authenticated but doesn't belong to a mapped department
    console.log('User department not mapped or not found');
    return NextResponse.redirect(new URL('/unauthorized', req.url));

  } catch (error) {
    console.error('Middleware Error:', error);
    // Clear the cookie and redirect to login if token is invalid
    const response = NextResponse.redirect(new URL('/login', req.url));
    response.cookies.delete('accessToken');
    return response;
  }
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};