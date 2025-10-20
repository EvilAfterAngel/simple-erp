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

export const formatDate = (dateString: string | null | undefined, p0: boolean): string => {
    if (!dateString) return 'N/A';

    // FIX: Use the robust parseDateTime utility instead of manual string concatenation
    const date = parseDateTime(dateString);

    if (!date) return 'Invalid Date';

    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
};

export const formatDateTime = (dateString: string | null | undefined, p0?: boolean): string => {
    if (!dateString) return 'N/A';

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

export const formatCurrency = (amount: string | number | null | undefined): string => {
    const numericAmount = typeof amount === 'string' ? parseFloat(amount ?? '0') : amount ?? 0;
     if (isNaN(numericAmount)) {
        return 'Tk 0.00';
     }
    return `Tk ${numericAmount.toFixed(2)}`;
};