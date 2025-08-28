// types/auth.ts
import { UserProfile } from './user'

// Token related types
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

// API Response types
export interface LoginResponse {
  loggedIn: boolean;
  user?: UserProfile;
  email?: string;
  error?: string;
  access?: string;
  refresh?: string;
  tokens?: {
    access: string;
    refresh: string;
  };
}


export interface LogoutResponse {
  success: boolean
  error?: string
}

export interface TokenResponse {
  email: string
  access: string
  refresh: string
}

// Context types
export interface AuthContextProps {
  user: UserProfile | null
  isAuthenticated: boolean
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  updateUserProfile: (data: Partial<UserProfile>) => Promise<void>
}

// Request types
export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
  firstName?: string
  lastName?: string
}

// Error types
export interface AuthError extends Error {
  status?: number
  code?: string
}

// User Profile Response type
export interface AuthResponse<T> {
  success: boolean
  data?: T
  error?: string
  status?: number
}

// API endpoints configuration type
export interface AuthEndpoints {
  login: string
  logout: string
  refresh: string
  register: string
  profile: string
  passwordReset: string
  passwordResetConfirm: string
}

// Auth configuration type
export interface AuthConfig {
  tokenName: string
  refreshTokenName: string
  tokenAge: number
  endpoints: AuthEndpoints
}