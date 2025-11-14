// app/api/public-organization/route.ts

import { NextResponse } from 'next/server';
import { API_BASE_URL } from '@/config/defaults';

// This ensures the route is not statically cached
export const dynamic = 'force-dynamic'; 

const ORG_PUBLIC_ENDPOINT = 'organization/organizations/get-default-public/';

export async function GET() {
  try {
    const cleanEndpoint = ORG_PUBLIC_ENDPOINT.startsWith('/') ? ORG_PUBLIC_ENDPOINT.slice(1) : ORG_PUBLIC_ENDPOINT;
    const url = `${API_BASE_URL}${cleanEndpoint}`;

    // This fetch runs on the server, directly to your backend
    const apiResponse = await fetch(url, { cache: 'no-store' });

    if (!apiResponse.ok) {
      // Forward the error from the backend
      return NextResponse.json(
        { error: `Backend API failed with status ${apiResponse.status}` },
        { status: apiResponse.status }
      );
    }
    
    if (apiResponse.status === 204) {
        return NextResponse.json(null, { status: 204 });
    }

    const data = await apiResponse.json();
    return NextResponse.json(data);

  } catch (error) {
    console.error("Failed in public-organization API route:", error);
    return NextResponse.json(
      { error: "Internal Server Error fetching public organization" },
      { status: 500 }
    );
  }
}