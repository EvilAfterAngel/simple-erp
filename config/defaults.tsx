// config/defaults.ts

// Define API_BASE_URL with a fallback value
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api';
if (!API_BASE_URL) {
  throw new Error('NEXT_PUBLIC_API_BASE_URL environment variable is not set');
}

// Define API_MEDIA_URL with a fallback value
export const API_MEDIA_URL = process.env.NEXT_PUBLIC_API_MEDIA_URL || 'http://localhost:8000';
if (!API_MEDIA_URL) {
  throw new Error('NEXT_PUBLIC_API_MEDIA_URL environment variable is not set');
}

// Export both endpoints
export const BACKEND_API_ENDPOINT = {
  API_BASE_URL,
  API_MEDIA_URL,
};
