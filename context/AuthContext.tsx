'use client';

import React, { createContext,useContext,useState,useEffect,ReactNode,useCallback,} from 'react';
import { useRouter } from 'next/navigation';
import {login as authLogin,logout as authLogout,getUser,verifyRefreshToken,refreshAccessToken,} from '@/lib/auth';
import { User } from '@/types/user';

interface AuthContextProps {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  verifyAndRefreshToken: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const logout = useCallback(async () => {
    try {
      await authLogout();
      setUser(null);
      setIsAuthenticated(false);
      router.push('/login');
    } catch (error) {
      console.error('Error during logout:', error);
    }
  }, [router]);

  const verifyAndRefreshToken = useCallback(async () => {
    try {
      const isRefreshTokenValid = await verifyRefreshToken();
      if (!isRefreshTokenValid) {
        await logout();
        return false;
      }

      const newTokens = await refreshAccessToken();
      if (newTokens) {
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error verifying or refreshing token:', error);
      await logout();
      return false;
    }
  }, [logout]);

  const loadUserFromCookies = useCallback(async () => {
    setLoading(true);
    try {
      const userData = await getUser();
      if (userData) {
        // Ensure the data from getUser() matches the User interface
        const adaptedUser: User = {
          ...userData,
          id: String(userData.id),  // Example adaptation if id is expected to be a string
          basic_salary: Number(userData.basic_salary), // Ensure basic_salary is a number
        }

        setUser(adaptedUser);
        setIsAuthenticated(true);
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
      setIsAuthenticated(false);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []); // Removed getUser from dependency array


  useEffect(() => {
    loadUserFromCookies();
  }, [loadUserFromCookies]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await authLogin(email, password);
      // Adapt the user data from the response to match the User interface
      if (response.user){
        const adaptedUser: User = {
            ...response.user,
            id: String(response.user.id), // Example, cast to string if necessary
            basic_salary: Number(response.user.basic_salary) //Ensure it is a number
        };
        setUser(adaptedUser);
        setIsAuthenticated(true);
      }

      router.push('/');
    } catch (error) {
      console.error('Login failed:', error);
      throw new Error('Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated, loading, login, logout, verifyAndRefreshToken }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};