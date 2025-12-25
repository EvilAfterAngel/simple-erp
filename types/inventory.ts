//types/inventory.ts


import { Product } from "@/app/(protected)/Inventory/product-catalogs/ProductTypes/ProductType";
import { PurchaseOrder } from "@/app/(protected)/Inventory/purchaseorder/types/POtype";
import { Warehouse } from "@/app/(protected)/Settings/warehouse/types/WarehouseTypes";

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}
type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export interface Branch {
  branch_created_at: string;
  created_by_email: string;
  created_by: number;
  warehouse_name: string;
  warehouse: number;
  is_active: boolean | undefined;
  id: number;
  name: string;
  address?: string;
  phone_number?: string;
  created_at?: string;
  updated_at?: string;
}

export interface BranchResponse {
  branches: Branch[];
  count: number;
}

export interface Department {
  department_name: string;
  id: number;
  name: string;
  branch?: number | Branch;
  manager?: string;
  phone?: string;
}

export interface Role {
    id: number;
    name: string; 
}

export interface Profile {
    image: string | null;
}

export interface CustomUser {
    name: string;
    id: number;
    email: string;
    first_name: string;
    last_name: string;
    branch: Branch | null;
    department: Department | null;
    emp_id: string;
    date_of_birth: string | null;
    gender: 'M' | 'F' | 'O' | null;
    phone_number: string | null;
    address: string | null;
    hire_date: string | null;
    nationality: string | null;
    emergency_contact_name: string | null;
    emergency_contact_relation: string | null;
    emergency_contact_phone: string | null;
    employment_type: string | null;
    education: string | null;
    work_experience: string | null;
    skills: string | null;
    national_id_number: string | null;
    father_name: string | null;
    mother_name: string | null;
    basic_salary: number;
    is_active: boolean;
    is_staff: boolean;
    is_superuser: boolean;
    groups: Role[];
    last_login: string | null;
    full_name: string;
    created_at: string;
    updated_at: string;
    profile: Profile;
    created_by_email: string | null;
}


export interface PurchasePayment {
    id: number;
    created_by: number | null;
    created_by_email: string | null;
    purchase_order: number;
    amount: number;
    payment_method: 'Cash' | 'Credit_Card' | 'Debit_Card' | 'Bank_Transfer' | 'Cheque' | 'Other';
    payment_date: string;
}

export interface DamagedProduct {
    id: number;
    created_by: number | null;
    created_by_email: string | null;
    product: number;
    quantity: number;
    reason: string;
    date_occurred: string;
    warehouse: number | null;
}

export interface Stock {
    id: number;
    product: Product;
    warehouse: Warehouse;
    quantity: number;
    minimum_quantity: number;
    reorder_quantity: number;
    incoming_stock: number;
    pre_sold_stock: number;
    available_for_sale: number;
}

// DTOs for create/update operations
export interface StockCreateDto {
    product_id: number;
    warehouse_id: number;
    quantity: number;
    minimum_quantity?: number;
    reorder_quantity?: number;
}

export interface StockUpdateDto {
    quantity?: number;
    minimum_quantity?: number;
    reorder_quantity?: number;
}

export interface StockTransfer {
    id: number;
    created_by: number | null;
    created_by_email: string | null;
    from_warehouse: number;
    to_warehouse: number;
    product: number;
    quantity: number;
    transfer_date: string;
}




export interface PurchaseChallan {
    id: number;
    created_by: CustomUser | null;
    created_by_email: string | null;
    order: PurchaseOrder;
    warehouse: Warehouse;
    status: 'in_progress' | 'delivered' | 'returned' | 'exchanged';
    delivery_date: string | null;
    created_at: string;
    updated_at: string;
}

export interface PurchaseChallanItem {
    id: number;
    created_by: number | null;
    created_by_email: string | null;
    challan: number;
    purchased_item: number;
    quantity: number;
    status: 'in_progress' | 'completed';
}

export interface PurchaseReturn {
    id: number;
    created_by: number | null;
    created_by_email: string | null;
    purchase_order_item: number;
    return_reason: string;
    purchase_return_date: string;
    processed: boolean;
    status: 'pending_claim' | 'submitted' | 'approved' | 'rejected';
}

export interface PurchaseExchange {
    id: number;
    created_by: number | null;
    created_by_email: string | null;
    returned_item_return: number;
    new_purchased_item: number;
    exchanged: boolean;
}

export interface PurchaseExchangeItem {
    id: number;
    created_by: number | null;
    created_by_email: string | null;
    purchase_exchange: number;
    returned_item: number;
    new_item: number;
    quantity: number;
}

export type PurchaseOrderStatus = 'draft' | 'ordered' | 'completed';