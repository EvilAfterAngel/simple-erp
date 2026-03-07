// app\(protected)\project-management\types\projecttypes.ts

export interface MinimalUser {
    id: number;
    first_name: string;
    last_name: string;
    full_name: string;
    email: string;
    emp_id?: string;
}

export interface ProjectAccount {
    id: number;
    name: string;
    balance: string;
}

export type ProjectStatus = 'PENDING' | 'APPROVED' | 'COMPLETED' | 'DELETED';

export interface Project {
    id: number;
    name: string;
    description: string;
    status: ProjectStatus;
    is_active: boolean;
    creator: MinimalUser;
    members: MinimalUser[];
    account: ProjectAccount | null;
    created_at: string;
    updated_at: string;
}

export interface ProjectCreatePayload {
    name: string;
    description: string;
    funding_source?: number;
    member_ids?: number[]; // Not members
}

export interface ProjectUpdatePayload extends Partial<ProjectCreatePayload> {
    status?: Project['status'];
    is_active?: boolean;
}

export type RequisitionStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'DISBURSED';

export interface RequisitionJustification {
    title: string;
    content: string;
}

export interface BudgetRequisition {
    id: number;
    project: string;
    title: string;
    requested_amount: string;
    status: RequisitionStatus;
    requested_by: MinimalUser;
    approved_by: MinimalUser | null;
    created_at: string;
    justifications: RequisitionJustification[];
}

export interface BudgetRequisitionCreatePayload {
    project_id: number;
    title: string;
    requested_amount: number | string;
    justifications: RequisitionJustification[];
}

export interface ProjectLogNote {
    title: string;
    content: string;
}

export type EntryType = 'INCOME' | 'EXPENSE';

export interface ProjectEntry {
    id: number;
    project: string;
    entry_type: EntryType;
    title: string;
    amount: string;
    created_at: string;
    created_by: MinimalUser;
    notes: ProjectLogNote[];
    transaction: number;
}

export interface ProjectEntryCreatePayload {
    project_id: number;
    entry_type: 'INCOME' | 'EXPENSE';
    title: string;
    amount: number;
    notes?: ProjectLogNote[];
}

export type DecimalString = string;

export interface ApiResponse<T> {
    data?: T;
    error?: string;
    message?: string;
}

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface ProjectWithParsedNumbers extends Omit<Project, 'account'> {
    account: ProjectAccountWithParsedNumbers | null;
}

export interface ProjectAccountWithParsedNumbers extends Omit<ProjectAccount, 'balance'> {
    balance: number;
    balanceRaw: string;
}

export interface BudgetRequisitionWithParsedNumbers extends Omit<BudgetRequisition, 'requested_amount'> {
    requested_amount: number;
    requested_amountRaw: string;
}