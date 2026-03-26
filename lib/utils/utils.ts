// /lib/utils/utils.ts

const parseDateTime = (dateString: string | null | undefined): Date | null => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? null : date;
};

export const formatDateOnly = (dateString: string | null | undefined): string => {
    const date = parseDateTime(dateString);
    if (!date) return 'N/A';
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
};

export const formatTimeOnly = (dateString: string | null | undefined): string => {
    const date = parseDateTime(dateString);
    if (!date) return 'N/A';

    return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });
};

export const formatTime = (date: string | Date): string => {
  const d = new Date(date);
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
};

export const formatDate = (dateInput: string | Date | null | undefined, format?: string): string => {
    if (!dateInput) return 'N/A';

    // Convert to Date object if it's a string
    const date = dateInput instanceof Date ? dateInput : parseDateTime(dateInput);

    if (!date) return 'Invalid Date';

    // Handle different format patterns
    if (format === 'PPP') {
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    } else if (format === 'yyyy-MM-dd') {
        // For API date format
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    } else {
        // Default format
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    }
};

export const formatDateTime = (dateString: string | null | undefined, options?: {
  timeStyle?: 'short' | 'medium' | 'long';
  dateStyle?: 'short' | 'medium' | 'long';
}): string => {
  if (!dateString) return 'N/A';
  const date = parseDateTime(dateString);
  if (!date) return 'Invalid Date';

  // We hardcode 'en-US' so the Server and Client always match
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

export const formatCurrency = (
  amount: string | number | null | undefined,
  options?: {
    currency?: string;
    notation?: 'standard' | 'compact';
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
    showSymbol?: boolean;
  }
): string => {
  const {
    currency = 'BDT',
    notation = 'standard',
    minimumFractionDigits = 2,
    maximumFractionDigits = 2,
    showSymbol = true
  } = options || {};

  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (numericAmount === null || numericAmount === undefined || isNaN(numericAmount)) {
    return showSymbol ? 'Tk 0.00' : '0.00';
  }

  // Handle compact notation for large amounts
  if (notation === 'compact' && Math.abs(numericAmount) >= 1000000) {
    const formatter = new Intl.NumberFormat('en-IN', {
      style: showSymbol ? 'currency' : 'decimal',
      currency: showSymbol ? currency : undefined,
      notation: 'compact',
      compactDisplay: 'short',
      minimumFractionDigits,
      maximumFractionDigits,
    });
    
    const formatted = formatter.format(numericAmount);
    return showSymbol && currency === 'BDT' 
      ? formatted.replace('BDT', 'Tk')
      : formatted;
  }

  const formatter = new Intl.NumberFormat('en-IN', {
    style: showSymbol ? 'currency' : 'decimal',
    currency: showSymbol ? currency : undefined,
    minimumFractionDigits,
    maximumFractionDigits,
  });

  const formatted = formatter.format(numericAmount);
  return showSymbol && currency === 'BDT' 
    ? formatted.replace('BDT', 'Tk')
    : formatted;
};


export const formatNumber = (
  value: number | string | null | undefined,
  options?: {
    decimals?: number;
    notation?: 'standard' | 'scientific' | 'engineering' | 'compact';
    compactDisplay?: 'short' | 'long';
    locale?: string;
  }
): string => {
  const {
    decimals = 0,
    notation = 'standard',
    compactDisplay = 'short',
    locale = 'en-IN' // Using India locale for comma separators
  } = options || {};

  const numericValue = typeof value === 'string' ? parseFloat(value) : value ?? 0;
  
  if (isNaN(numericValue) || numericValue === null || numericValue === undefined) {
    return '0';
  }

  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    notation,
    compactDisplay
  }).format(numericValue);
};

export const formatPercentage = (
  value: number | string | null | undefined,
  decimals: number = 1
): string => {
  const numericValue = typeof value === 'string' ? parseFloat(value) : value ?? 0;
  
  if (isNaN(numericValue) || numericValue === null || numericValue === undefined) {
    return '0%';
  }

  const percentageValue = numericValue * 100;
  
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    style: 'percent',
  }).format(percentageValue / 100);
};

/**
 * Formats a large number with appropriate suffix (K, M, B)
 * @param value - The number to format
 * @param decimals - Number of decimal places
 * @returns Abbreviated number string
 */
export const formatCompactNumber = (
  value: number | string | null | undefined,
  decimals: number = 1
): string => {
  return formatNumber(value, {
    decimals,
    notation: 'compact',
    compactDisplay: 'short'
  });
};

/**
 * Formats a number for display in tables (with consistent alignment)
 * @param value - The number to format
 * @param type - The type of number ('currency', 'percent', 'number')
 * @returns Formatted string with proper spacing
 */
export const formatTableCell = (
  value: number | string | null | undefined,
  type: 'currency' | 'percent' | 'number' | 'compact' = 'number',
  options?: {
    currencyDecimals?: number;
    percentDecimals?: number;
    numberDecimals?: number;
  }
): string => {
  if (value === null || value === undefined) {
    return '-';
  }

  switch (type) {
    case 'currency':
      return formatCurrency(value);
    case 'percent':
      return formatPercentage(value, options?.percentDecimals);
    case 'compact':
      return formatCompactNumber(value, options?.numberDecimals);
    case 'number':
    default:
      return formatNumber(value, { decimals: options?.numberDecimals || 2 });
  }
};

/**
 * Formats a range between two numbers (for displaying min-max)
 * @param min - Minimum value
 * @param max - Maximum value
 * @param separator - Separator between values
 * @returns Formatted range string
 */
export const formatRange = (
  min: number | string | null | undefined,
  max: number | string | null | undefined,
  separator: string = ' - '
): string => {
  const formattedMin = formatNumber(min, { decimals: 0 });
  const formattedMax = formatNumber(max, { decimals: 0 });
  
  return `${formattedMin}${separator}${formattedMax}`;
};

/**
 * Calculates and formats growth/change percentage
 * @param current - Current value
 * @param previous - Previous value
 * @param decimals - Number of decimal places
 * @returns Formatted growth percentage with sign
 */
export const formatGrowth = (
  current: number | string | null | undefined,
  previous: number | string | null | undefined,
  decimals: number = 1
): string => {
  const currentNum = typeof current === 'string' ? parseFloat(current) : current ?? 0;
  const previousNum = typeof previous === 'string' ? parseFloat(previous) : previous ?? 0;
  
  if (previousNum === 0) {
    return currentNum > 0 ? '+∞%' : '0%';
  }
  
  const growth = ((currentNum - previousNum) / Math.abs(previousNum)) * 100;
  const sign = growth >= 0 ? '+' : '';
  
  return `${sign}${formatPercentage(growth / 100, decimals)}`;
};

/**
 * Formats a duration in hours/minutes
 * @param hours - Number of hours (can be decimal)
 * @returns Formatted duration string
 */
export const formatDuration = (hours: number | string | null | undefined): string => {
  const totalHours = typeof hours === 'string' ? parseFloat(hours) : hours ?? 0;
  
  if (isNaN(totalHours) || totalHours === 0) {
    return '0h';
  }
  
  const wholeHours = Math.floor(totalHours);
  const minutes = Math.round((totalHours - wholeHours) * 60);
  
  if (wholeHours === 0) {
    return `${minutes}m`;
  } else if (minutes === 0) {
    return `${wholeHours}h`;
  } else {
    return `${wholeHours}h ${minutes}m`;
  }
};

/**
 * Checks if a value is a valid number
 * @param value - Value to check
 * @returns Boolean indicating if the value is a valid number
 */
export const isValidNumber = (value: any): boolean => {
  if (value === null || value === undefined) return false;
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return !isNaN(num) && isFinite(num);
};

/**
 * Safely parses a string to number with fallback
 * @param value - Value to parse
 * @param fallback - Fallback value if parsing fails
 * @returns Parsed number or fallback
 */
export const safeParseFloat = (
  value: string | number | null | undefined,
  fallback: number = 0
): number => {
  if (value === null || value === undefined) return fallback;
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return isNaN(num) ? fallback : num;
};

/**
 * Get user initials from user object
 */
export const getUserInitials = (user: { 
    full_name?: string; 
    first_name?: string; 
    last_name?: string; 
    email?: string 
}): string => {
    if (user.full_name) {
        const parts = user.full_name.split(" ");
        if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
        return user.full_name.slice(0, 2).toUpperCase();
    }
    if (user.first_name && user.last_name) {
        return `${user.first_name[0]}${user.last_name[0]}`.toUpperCase();
    }
    if (user.email) {
        return user.email.slice(0, 2).toUpperCase();
    }
    return "U";
};