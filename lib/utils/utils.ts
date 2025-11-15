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

export const formatDateTime = (dateString: string | null | undefined, p0: { timeStyle: string; }): string => {
    if (!dateString) return 'N/A';
    const date = parseDateTime(dateString);
    if (!date) return 'Invalid Date';

    return date.toLocaleString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });
};

//export const formatCurrency = (amount: string | number | null | undefined): string => {
//    const numericAmount = typeof amount === 'string' ? parseFloat(amount ?? '0') : amount ?? 0;
//     if (isNaN(numericAmount)) {
//        return 'Tk 0.00';
//     }
//    return `Tk ${numericAmount.toFixed(2)}`;
//};

export const formatBusinessDateTime = (dateString: string | null | undefined): string => {
    if (!dateString) return 'N/A';
    const date = parseDateTime(dateString);
    if (!date) return 'Invalid Date';

    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Dhaka',
    });
};

export const formatCurrency = (amount: string | number | null | undefined): string => {
    const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (numericAmount === null || numericAmount === undefined || isNaN(numericAmount)) {
        return 'Tk 0.00';
    }
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'BDT',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(numericAmount).replace('BDT', 'Tk ');
};

export const getAbsoluteImageUrl = (imageUrl: string): string => {
  if (!imageUrl) return '';
  if (imageUrl.startsWith('http')) return imageUrl;
  const baseUrl = process.env.NEXT_PUBLIC_API_MEDIA_URL || 'http://localhost:8000';
  return `${baseUrl}${imageUrl}`;
};