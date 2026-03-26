// hooks/useInfiniteUsers.ts
import { useState, useCallback, useEffect, useRef } from 'react'; // Add useRef
import { getUsers } from '@/app/(protected)/Settings/users/actions/userActions';
import { MinimalUser } from "@/app/(protected)/Settings/users/types/UserTypes";
import { useDebounce } from "use-debounce";

export function useInfiniteUsers(pageSize: number = 10) {
    const [users, setUsers] = useState<MinimalUser[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [debouncedSearch] = useDebounce(search, 500);
    
    // Add a ref to track if this is the initial mount
    const isInitialMount = useRef(true);

    const fetchUsers = useCallback(async (pageNum: number, searchTerm: string, append: boolean) => {
        // Prevent fetching if already loading
        if (loading) return;
        
        setLoading(true);
        setError(null);
        try {
            const response = await getUsers({ 
                page: pageNum, 
                page_size: pageSize, 
                search: searchTerm 
            });

            const mapped: MinimalUser[] = response.results.map(u => ({
                id: u.id,
                first_name: u.first_name,
                last_name: u.last_name,
                email: u.email,
                full_name: u.full_name || `${u.first_name} ${u.last_name}`
            }));

            setUsers(prev => append ? [...prev, ...mapped] : mapped);
            setHasMore(!!response.next);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to fetch users");
        } finally {
            setLoading(false);
        }
    }, [pageSize, loading]); // Add loading to dependencies

    // Handle search changes
    useEffect(() => {
        // Skip the initial mount if you want
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }
        
        setPage(1);
        fetchUsers(1, debouncedSearch, false);
    }, [debouncedSearch]); // Remove fetchUsers from dependencies

    // Handle load more
    const loadMore = useCallback(() => {
        if (!loading && hasMore) {
            const nextPage = page + 1;
            setPage(nextPage);
            fetchUsers(nextPage, debouncedSearch, true);
        }
    }, [loading, hasMore, page, debouncedSearch, fetchUsers]);

    return { 
        users, 
        loading, 
        hasMore, 
        loadMore, 
        searchUsers: setSearch,
        reset: () => setSearch(''),
        error 
    };
}