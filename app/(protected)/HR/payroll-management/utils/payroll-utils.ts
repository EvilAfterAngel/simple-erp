// app\(protected)\HR\payroll-management\utils\payroll-utils.ts

export const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
];

export function getMonthName(monthNumber: number): string {
    return MONTH_NAMES[monthNumber - 1] || '';
}

export function getPayslipStatusColor(status: string): string {
    const colors: Record<string, string> = {
        GENERATED: 'bg-blue-100 text-blue-800 border-blue-200',
        PAID: 'bg-green-100 text-green-800 border-green-200',
        CANCELLED: 'bg-red-100 text-red-800 border-red-200',
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
}

export function getPayslipStatusLabel(status: string): string {
    const labels: Record<string, string> = {
        GENERATED: 'Generated',
        PAID: 'Paid',
        CANCELLED: 'Cancelled',
    };
    return labels[status] || status;
}