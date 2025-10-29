'use client';

import { getUser, User } from '@/lib/auth';
import { useState, useEffect } from 'react';

// 1. Import getUser and the User type from your auth server actions.
//    Adjust the path if your auth file is located elsewhere.


export function useUserPermissions() {
  // 2. We will use the 'User' type directly from your auth file for consistency.
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      setLoading(true);
      try {
        // 3. Call the imported `getUser` server action directly.
        //    This replaces the mock function call.
        const userData = await getUser(); 
        setUser(userData);
      } catch (error) {
        console.error('Failed to fetch user:', error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  // The rest of this hook is perfect and doesn't need to change.
  // It will now work with the REAL user data fetched from your server.
  const userGroups = user?.groups?.map(g => g.name) || [];

  const isAdmin = userGroups.includes('Admin');
  const isManager = userGroups.includes('Manager');
  const isSaleSupport = userGroups.includes('Sale Support');
  const isInventorySupport = userGroups.includes('Inventory Support');
  const isRegularUser = userGroups.includes('User') && !isAdmin && !isManager && !isSaleSupport;

  return {
    user,
    loading,
    isAdmin,
    isManager,
    isRegularUser,
    isSaleSupport,
    isInventorySupport
  };
}