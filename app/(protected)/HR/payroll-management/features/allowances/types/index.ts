// payroll-management/features/allowances/types/index.ts

export interface Allowance {
  id: number;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

export interface AllowanceCreatePayload {
  name: string;
  description?: string;
}

export interface AllowanceUpdatePayload extends Partial<AllowanceCreatePayload> {
  is_active?: boolean;
}

export interface AllowanceFormData {
  name: string;
  description: string;
}
