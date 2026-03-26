"use client";

import { useState, useCallback, useEffect, useRef } from 'react';
import { getActiveEmployeesPaginated } from '@/app/(protected)/HR/payroll-management/actions/payroll-actions';
import { EmployeeDetails } from '@/app/(protected)/HR/payroll-management/types/payroll-types';
import { useDebounce } from "use-debounce";

export function useInfiniteEmployees(pageSize: number = 10) {
    const [employees, setEmployees] = useState<EmployeeDetails[]>([]);
    const [hasMore, setHasMore] = useState(true);
    const [search, setSearch] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [debouncedSearch] = useDebounce(search, 500);
    
    // pageRef and isLoadingRef are critical to stop the infinite loop
    const pageRef = useRef(1);
    const isLoadingRef = useRef(false);
    const [uiLoading, setUiLoading] = useState(false);

    const fetchEmployees = useCallback(async (pageNum: number, searchTerm: string, append: boolean) => {
        // Stop overlapping requests immediately
        if (isLoadingRef.current) return;
        
        isLoadingRef.current = true;
        setUiLoading(true);
        setError(null);

        try {
            const params = new URLSearchParams();
            params.append('page', pageNum.toString());
            params.append('page_size', pageSize.toString());
            if (searchTerm) params.append('search', searchTerm);

            // Using YOUR robust action here
            const response = await getActiveEmployeesPaginated(params);
            
            setEmployees(prev => {
                if (!append) return response.results;
                const existingIds = new Set(prev.map(e => e.id));
                const uniqueNew = response.results.filter(item => !existingIds.has(item.id));
                return [...prev, ...uniqueNew];
            });

            setHasMore(!!response.next);
            pageRef.current = pageNum;
        } catch (err) {
            setError("Failed to load employees");
            setHasMore(false);
        } finally {
            isLoadingRef.current = false;
            setUiLoading(false);
        }
    }, [pageSize]);

    useEffect(() => {
        fetchEmployees(1, '', false);
    }, [fetchEmployees]);

    useEffect(() => {
        pageRef.current = 1;
        fetchEmployees(1, debouncedSearch, false);
    }, [debouncedSearch, fetchEmployees]);

    const loadMore = useCallback(() => {
        if (!isLoadingRef.current && hasMore) {
            fetchEmployees(pageRef.current + 1, debouncedSearch, true);
        }
    }, [hasMore, debouncedSearch, fetchEmployees]);

    // Fixes the TS Property 'reset' does not exist error
    const reset = useCallback(() => {
        setSearch('');
        setEmployees([]);
        pageRef.current = 1;
        setHasMore(true);
        setError(null);
    }, []);

    return { 
        employees, 
        loading: uiLoading, 
        hasMore, 
        loadMore, 
        setSearch, 
        searchTerm: search, 
        error, 
        reset 
    };
}