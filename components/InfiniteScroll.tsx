"use client";

import { useEffect, useRef } from 'react';

export function InfiniteScroll({ loadMore, hasMore, loading, children }: any) {
    const sensorRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Don't even start observing if we are already fetching or done
        if (loading || !hasMore) return;

        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) {
                loadMore();
            }
        }, { threshold: 0.1 });

        if (sensorRef.current) observer.observe(sensorRef.current);
        
        return () => observer.disconnect();
    }, [loadMore, hasMore, loading]);

    return (
        <>
            {children}
            <div ref={sensorRef} className="h-10 w-full" />
        </>
    );
}