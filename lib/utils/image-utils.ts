// lib/utils/image-utils.ts

import { API_MEDIA_URL } from "@/config/defaults";

/**
 * Convert relative image URLs to absolute URLs
 * Handles both relative paths and already absolute URLs
 */
export function getAbsoluteImageUrl(imageUrl: string | null | undefined): string {
  if (!imageUrl) {
    // Return a placeholder or empty string
    return '';
  }
  
  // If the URL is already absolute (starts with http:// or https://)
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  
  // If it starts with /media/, it's a relative media URL
  if (imageUrl.startsWith('/media/')) {
    return `${API_MEDIA_URL}${imageUrl}`;
  }
  
  // If it starts with media/ (without leading slash)
  if (imageUrl.startsWith('media/')) {
    return `${API_MEDIA_URL}/${imageUrl}`;
  }
  
  // For any other relative paths
  return `${API_MEDIA_URL}/${imageUrl}`;
}