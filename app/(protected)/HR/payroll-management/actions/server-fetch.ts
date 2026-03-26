// app/(protected)/HR/payroll-management/actions/server-fetch.ts
"use server";

import { API_BASE_URL } from "@/config/defaults";
import { getValidAccessToken } from "@/lib/auth";

// Cache implementation
interface CacheEntry {
  data: any;
  timestamp: number;
  etag?: string;
  headers?: Record<string, string>;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Define proper types for cache config
interface CacheConfig {
  enabled: boolean;
  ttl?: number; // Make ttl optional since not all methods need it
  invalidateOnWrite?: boolean; // Whether to invalidate cache on write operations
}

// Configure which methods to cache and for how long
const CACHE_CONFIG: Record<string, CacheConfig> = {
  GET: {
    enabled: true,
    ttl: 5 * 60 * 1000, // 5 minutes
    invalidateOnWrite: false,
  },
  POST: {
    enabled: false, // Don't cache mutations
    invalidateOnWrite: true, // Invalidate related cache on POST
  },
  PUT: {
    enabled: false,
    invalidateOnWrite: true,
  },
  PATCH: {
    enabled: false,
    invalidateOnWrite: true,
  },
  DELETE: {
    enabled: false,
    invalidateOnWrite: true,
  },
};

// Clear cache for specific patterns (useful after mutations)
export async function invalidateCache(
  pattern?: RegExp | string,
): Promise<void> {
  if (!pattern) {
    cache.clear();
    console.debug("Cache cleared completely");
    return;
  }

  const regex = pattern instanceof RegExp ? pattern : new RegExp(pattern);
  let invalidatedCount = 0;

  for (const [key, value] of cache.entries()) {
    if (regex.test(key)) {
      cache.delete(key);
      invalidatedCount++;
    }
  }

  if (invalidatedCount > 0) {
    console.debug(
      `Invalidated ${invalidatedCount} cache entries matching pattern: ${pattern}`,
    );
  }
}

// Generate cache key from URL and options
function getCacheKey(url: string, options: RequestInit = {}): string {
  // Only cache based on URL and important headers
  const method = options.method || "GET";
  const body = options.body ? JSON.stringify(options.body) : "";
  // Include relevant query params in cache key
  const urlObj = new URL(url);
  const queryString = urlObj.searchParams.toString();
  return `${method}:${urlObj.pathname}${queryString ? `?${queryString}` : ""}:${body}`;
}

// Extract endpoint pattern from URL for cache invalidation
function getEndpointPattern(url: string): string {
  try {
    const urlObj = new URL(url);
    // Get base path without query params and without trailing slash
    const basePath = urlObj.pathname.replace(/\/$/, "");
    // Match all cache keys that start with this base path
    return `GET:${basePath}`;
  } catch (e) {
    return url;
  }
}

async function handleApiError(response: Response): Promise<never> {
  let errorMessage = `API Error: ${response.status} ${response.statusText}`;
  try {
    const errorData = await response.json();
    if (
      response.status === 400 &&
      typeof errorData === "object" &&
      errorData !== null
    ) {
      errorMessage = Object.entries(errorData)
        .map(
          ([key, value]) =>
            `${key}: ${Array.isArray(value) ? value.join(", ") : value}`,
        )
        .join("; ");
    } else if (response.status === 403) {
      errorMessage =
        errorData?.detail ||
        "You do not have permission to perform this action";
    } else if (response.status === 404) {
      errorMessage = errorData?.detail || "Resource not found";
    } else if (response.status === 500) {
      errorMessage = "Internal server error. Please try again later.";
    } else {
      errorMessage =
        errorData?.detail || errorData?.message || JSON.stringify(errorData);
    }
  } catch (e) {
    console.error("Failed to parse error response:", e);
    // Fallback to status text
    if (response.status === 403) {
      errorMessage =
        "Access denied. You do not have permission to perform this action.";
    }
  }

  // Log error for debugging (but don't expose to client)
  console.error(`API Error ${response.status}:`, {
    url: response.url,
    errorMessage,
  });

  throw new Error(errorMessage);
}

export async function apiFetch(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  const accessToken = await getValidAccessToken();

  if (!accessToken) {
    throw new Error("Authentication required");
  }

  const url = endpoint.startsWith("http")
    ? endpoint
    : `${API_BASE_URL}${endpoint}`;
  const method = options.method || "GET";

  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${accessToken}`);

  // Add user context for audit logging (if available)
  if (typeof window !== "undefined") {
    const user = localStorage.getItem("user");
    if (user) {
      try {
        const userData = JSON.parse(user);
        if (userData.id) {
          headers.set("X-User-ID", String(userData.id));
        }
      } catch (e) {
        // Ignore parsing errors
      }
    }
  }

  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  // Check cache for GET requests
  const cacheConfig = CACHE_CONFIG[method as keyof typeof CACHE_CONFIG];
  if (cacheConfig?.enabled) {
    const cacheKey = getCacheKey(url, options);
    const cached = cache.get(cacheKey);

    // Add ETag for conditional requests if available
    if (cached?.etag) {
      headers.set("If-None-Match", cached.etag);
    }

    // Return cached data if valid
    if (
      cached &&
      Date.now() - cached.timestamp < (cacheConfig.ttl || CACHE_TTL)
    ) {
      console.debug(`Cache HIT: ${cacheKey}`);
      // Return a mock Response object with cached data
      return new Response(JSON.stringify(cached.data), {
        status: 200,
        headers: new Headers({
          "Content-Type": "application/json",
          "X-Cache": "HIT",
          ...cached.headers,
        }),
      });
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
    cache: "no-store", // Don't use browser cache, we have our own
  });

  // Handle 304 Not Modified (return cached data)
  if (response.status === 304 && cacheConfig?.enabled) {
    const cacheKey = getCacheKey(url, options);
    const cached = cache.get(cacheKey);
    if (cached) {
      console.debug(`Cache REVALIDATED: ${cacheKey}`);
      return new Response(JSON.stringify(cached.data), {
        status: 200,
        headers: new Headers({
          "Content-Type": "application/json",
          "X-Cache": "REVALIDATED",
          ...cached.headers,
        }),
      });
    }
  }

  if (!response.ok) {
    // Invalidate cache on error responses for this endpoint
    if (method === "GET") {
      const cacheKey = getCacheKey(url, options);
      cache.delete(cacheKey);
      console.debug(`Cache invalidated due to error: ${cacheKey}`);
    }
    return handleApiError(response);
  }

  // Clone response so we can read it and cache it
  const clonedResponse = response.clone();

  // Cache successful GET responses
  if (cacheConfig?.enabled) {
    try {
      const data = await clonedResponse.json();
      const cacheKey = getCacheKey(url, options);
      const etag = response.headers.get("ETag") || undefined;

      // Extract headers to cache (for pagination info)
      const cachedHeaders: Record<string, string> = {};
      const headersToCache = ["X-Total-Count", "X-Page", "X-Page-Size"];
      headersToCache.forEach((header) => {
        const value = response.headers.get(header);
        if (value) {
          cachedHeaders[header] = value;
        }
      });

      cache.set(cacheKey, {
        data,
        timestamp: Date.now(),
        etag,
        headers: cachedHeaders,
      });

      console.debug(`Cache MISS - Stored: ${cacheKey}`);

      // Return original response with cache header
      const newResponse = new Response(JSON.stringify(data), {
        status: response.status,
        statusText: response.statusText,
        headers: new Headers({
          ...Object.fromEntries(response.headers.entries()),
          "X-Cache": "MISS",
        }),
      });
      return newResponse;
    } catch (e) {
      // If response can't be parsed as JSON, don't cache
      console.debug("Response not cacheable (not JSON)");
    }
  }

  return response;
}

// Helper function to invalidate cache after mutations
export async function apiMutate(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  const method = options.method || "POST";
  const response = await apiFetch(endpoint, options);

  // Invalidate related cache patterns for write operations
  const cacheConfig = CACHE_CONFIG[method as keyof typeof CACHE_CONFIG];
  if (cacheConfig?.invalidateOnWrite) {
    // Get base endpoint pattern (without query params)
    const url = endpoint.startsWith("http")
      ? endpoint
      : `${API_BASE_URL}${endpoint}`;
    const pattern = getEndpointPattern(url);

    // Invalidate cache for this endpoint and all list endpoints
    await invalidateCache(pattern);

    // Also invalidate summary endpoints if this is a payroll operation
    if (
      endpoint.includes("/payslips/") ||
      endpoint.includes("/periods/") ||
      endpoint.includes("/salary-structures/")
    ) {
      await invalidateCache(/GET:.*\/summary\//);
      await invalidateCache(/GET:.*\/recent_activity\//);
      await invalidateCache(/GET:.*\/statistics\//);
    }

    console.debug(`Cache invalidated for mutations on: ${pattern}`);
  }

  return response;
}

// Specialized functions for payroll operations with automatic cache invalidation
export async function apiPayrollFetch(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  return apiFetch(endpoint, options);
}

export async function apiPayrollMutate(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  const response = await apiMutate(endpoint, options);

  // Special handling for payroll operations
  const method = options.method || "POST";
  if (method !== "GET") {
    // Invalidate all payroll-related cache
    await invalidateCache(/GET:.*\/payroll\//);

    // If it's a bulk operation, also invalidate employee lists
    if (endpoint.includes("bulk")) {
      await invalidateCache(/GET:.*\/users\/\?is_active=true/);
      await invalidateCache(
        /GET:.*\/salary-structures\/employees-without-structure/,
      );
    }
  }

  return response;
}

// Helper to clear all cache (useful after major operations)
export async function clearAllCache(): Promise<void> {
  cache.clear();
  console.debug("All cache cleared");
}

// Helper to get cache stats (for debugging) - NOW ASYNC
export async function getCacheStats(): Promise<{ size: number; keys: string[] }> {
  return {
    size: cache.size,
    keys: Array.from(cache.keys()),
  };
}