// payroll-management/features/deductions/types/index.ts

export interface Deduction {
  id: number;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

export interface DeductionCreatePayload {
  name: string;
  description?: string;
}

export interface DeductionUpdatePayload extends Partial<DeductionCreatePayload> {
  is_active?: boolean;
}
