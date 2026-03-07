// FILE: app\(protected)\HR\payroll-management\types\utilityTypes.ts

// For dropdown selections
export interface SelectOption {
  value: number | string;
  label: string;
}

// For form fields
export interface FormField<T> {
  value: T;
  error?: string;
  touched: boolean;
}

// For data table columns
export interface ColumnDefinition<T> {
  key: keyof T | string;
  label: string;
  sortable?: boolean;
  filterable?: boolean;
  render?: (item: T) => React.ReactNode;
}

// For API responses
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
}

// For toast notifications
export interface PayrollNotification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  timestamp: Date;
}