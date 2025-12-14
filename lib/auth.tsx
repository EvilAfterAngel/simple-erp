//frontend\lib\auth.ts
'use server';

import { cookies } from 'next/headers';
import { API_BASE_URL } from '@/config/defaults';
import { User } from '@/types/user'; 

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface Branch {
  id: number;
  name: string;
}

export interface Department {
  id: number;
  department_name: string;
}

export interface Permission {
  id: number;
  name: string;
  codename: string;
}

export interface Group {
  id: number;
  name: string;
  permissions: Permission[];
}

export interface LoginResponse {
  user: User;
  tokens: AuthTokens;
}

const setAuthCookies = async (tokens: AuthTokens) => {
  const cookieStore = cookies();
  (await cookieStore).set('accessToken', tokens.access, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24,
    path: '/',
    sameSite: 'strict',
  });
  (await cookieStore).set('refreshToken', tokens.refresh, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
    sameSite: 'strict',
  });
};

const resetAuthCookies = async () => {
  const cookieStore = cookies();
  (await cookieStore).delete('accessToken');
  (await cookieStore).delete('refreshToken');
};

const isAuthenticated = async (): Promise<boolean> => {
  const cookieStore = cookies();
  return !!(await cookieStore).get('accessToken')?.value;
};

const login = async (email: string, password: string): Promise<LoginResponse> => {
  const res = await fetch(`${API_BASE_URL}/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) throw new Error(`Login failed: ${res.statusText}`);

  const data = await res.json();
  await setAuthCookies({ access: data.access, refresh: data.refresh });

  return {
    user: data.user,
    tokens: {
      access: data.access,
      refresh: data.refresh,
    },
  };
};

const logout = async (): Promise<void> => {
  const cookieStore = cookies();
  const refreshToken = (await cookieStore).get('refreshToken')?.value;
  const accessToken = (await cookieStore).get('accessToken')?.value;

  if (!refreshToken || !accessToken) return;

  try {
    await fetch(`${API_BASE_URL}/auth/logout/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  } finally {
    await resetAuthCookies();
  }
};

const verifyRefreshToken = async (): Promise<boolean> => {
  const refreshToken = (await cookies()).get('refreshToken')?.value;
  if (!refreshToken) return false;

  try {
    const res = await fetch(`${API_BASE_URL}/verify-refresh-token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: refreshToken }),
    });
    return res.ok;
  } catch {
    return false;
  }
};

const refreshAccessToken = async (): Promise<AuthTokens | null> => {
  const refreshToken = (await cookies()).get('refreshToken')?.value;
  if (!refreshToken) return null;

  const res = await fetch(`${API_BASE_URL}/auth/token-refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: refreshToken }),
  });

  if (!res.ok) return null;

  const data = await res.json();
  await setAuthCookies({ access: data.access, refresh: data.refresh });
  return { access: data.access, refresh: data.refresh };
};

const isTokenExpired = (token: string): boolean => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expiry = payload.exp * 1000;
    return Date.now() >= expiry - 5 * 60 * 1000;
  } catch {
    return true;
  }
};

const getValidAccessToken = async (): Promise<string | null> => {
  const accessToken = (await cookies()).get('accessToken')?.value;
  if (!accessToken || isTokenExpired(accessToken)) {
    const newTokens = await refreshAccessToken();
    return newTokens?.access || null;
  }
  return accessToken;
};

const getUser = async (): Promise<User | null> => {
  const accessToken = await getValidAccessToken();
  if (!accessToken) return null;
  const res = await fetch(`${API_BASE_URL}/auth/me/`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: 'no-store',
  });

  if (!res.ok) return null;

  return res.json();
};

const getUIRulesForUser = async (): Promise<string[]> => {
  const accessToken = await getValidAccessToken();
  if (!accessToken) {
    return [];
  }

  try {
    const res = await fetch(`${API_BASE_URL}/ui/ui-rules/`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      console.error('Failed to fetch UI rules:', res.statusText);
      return [];
    }

    const data = await res.json();
    const rules: { route_patterns: string[] }[] = data.results;

    if (!rules || !Array.isArray(rules)) {
      console.warn('UI rules response is not in the expected format.');
      return [];
    }
    const allRoutePatterns = rules.flatMap(rule => rule.route_patterns);
    return [...new Set(allRoutePatterns)];

  } catch (error) {
    console.error('Error while fetching UI rules:', error);
    return [];
  }
};

export {
  setAuthCookies,
  resetAuthCookies,
  isAuthenticated,
  login,
  logout,
  verifyRefreshToken,
  refreshAccessToken,
  isTokenExpired,
  getValidAccessToken,
  getUser,
  getUIRulesForUser,
};
