'use server';
import { API_BASE_URL, API_MEDIA_URL } from '@/config/defaults';
import { getValidAccessToken } from '@/lib/auth';

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) throw new Error("Authentication failed: No access token.");

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);

    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
    const url = `${API_BASE_URL}${cleanEndpoint}`;

    const response = await fetch(url, {
        ...options,
        headers,
        cache: 'no-store',
    });

    if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return response;
}

export interface CompanyLogoData {
    logoUrl: string | null;
    companyName: string;
}

export const fetchCompanyLogoData = async (): Promise<CompanyLogoData | null> => {
    try {
        const response = await apiFetch('organization/organizations/get-default-public/');
        const orgData = await response.json();

        // Extract just the name and logo from your JSON structure
        const { name, logo } = orgData;

        // Build the logo URL
        let logoUrl: string | null = null;
        if (logo) {
            if (logo.startsWith('http://') || logo.startsWith('https://')) {
                logoUrl = logo;
            } else {
                const mediaBase = API_MEDIA_URL.endsWith('/') ? API_MEDIA_URL : `${API_MEDIA_URL}/`;
                logoUrl = `${mediaBase}${logo}`;
            }
        }

        return {
            logoUrl,
            companyName: name || ''
        };

    } catch (error: any) {
        console.error("Error fetching company logo data:", error);
        return null;
    }
};