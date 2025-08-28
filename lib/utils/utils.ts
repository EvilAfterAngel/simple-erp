// /lib/utils/utils.ts

/**
 * Formats a DATE-ONLY string (e.g., "2024-06-05") into a readable date.
 * Use this for Django's DateField.
 */
export const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return 'N/A';

    // This correctly handles the "6 AM" issue for date-only strings.
    const date = new Date(dateString + 'T00:00:00');

    if (isNaN(date.getTime())) return 'Invalid Date';

    // Note: No hour or minute options.
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
};

/**
 * Formats a full DATETIME string (e.g., "2024-06-05T10:30:00Z") into a readable date and time.
 * Use this for Django's DateTimeField.
 */
export const formatDateTime = (dateString: string | null | undefined): string => {
    if (!dateString) return 'N/A';

    // Full ISO strings are parsed correctly by default. No modifications needed.
    const date = new Date(dateString);

    if (isNaN(date.getTime())) return 'Invalid Date';

    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
};

/**
 * Formats a number or string into a currency string.
 */
export const formatCurrency = (amount: string | number | null | undefined): string => {
    const numericAmount = typeof amount === 'string' ? parseFloat(amount ?? '0') : amount ?? 0;
     if (isNaN(numericAmount)) {
        return 'Tk 0.00';
     }
    return `Tk ${numericAmount.toFixed(2)}`;
};