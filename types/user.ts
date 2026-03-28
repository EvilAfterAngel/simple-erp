// src/types/user.ts
import { Branch } from "./inventory";
import { Department } from "./inventory";

export interface Permission {
  id: number;
  name: string;
  codename: string;
}

export interface Group {
  id: number;
  name: string; // This will be 'User', 'Manager', or 'Administrator'
  permissions: Permission[];
}

export interface User {
  basic_salary?: string;
  id: number;
  full_name: string;
  image?: string | File | null;
  avatar?: string | null;
  email: string;
  first_name?: string;
  last_name?: string;
  is_active?: boolean;
  is_staff?: boolean;
  groups: Group[]; // Already correct
  branch?: Branch | null;
  department?: { department_name: string };
  last_login?: Date | null;
  emp_id?: string;
  date_of_birth?: string;
  gender?: Gender;
  phone_number?: string;
  address?: string;
  hire_date?: string;
  salary?: string;
  nationality?: string;
  emergency_contact_name?: string;
  emergency_contact_relation?: string;
  emergency_contact_phone?: string;
  employment_type?: EmploymentType;
  education?: string;
  work_experience?: string;
  skills?: string;
  national_id_number?: string;
  father_name?: string;
  mother_name?: string;
  originalBranchId?: number;
  originalDepartmentId?: number;
  password?: string;
  is_superuser: boolean;
  allowedRoutes: string[]; // Already there
}

// Add this new type for UI rules
export interface UiRule {
  id?: number;
  group_name: string; // 'User', 'Manager', or 'Administrator'
  department_name: string;
  route_patterns: string[]; // e.g., ['/inventory/*', '/pos/*']
  name?: string;
}

// Add this for API response wrappers
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ChangePasswordData {
  old_password: string;
  new_password: string;
}

export interface UserProfile extends User {
  phone_number?: string;
  address?: string;
}

export interface UserProfileResponse {
  is_manager: string;
  is_staff: string;
  groups: Group[];
  full_name: string;
  profile: {
    image?: string;
  };
  last_name: string;
  first_name: string;
  avatar: string;
  email: string;
  user: {
    id: number;
    username?: string;
  };
  createdAt: string;
  updatedAt: string;
  status?: string;
  message?: string;
}

export interface UserListResponse {
  users: User[];
  total: number;
}

export interface UserWithPassword extends User {
  password: string;
}

export enum Gender {
  Male = "male",
  Female = "female",
  Other = "other",
}

export enum EmploymentType {
  FullTime = "full-time",
  PartTime = "part-time",
  Contract = "contract",
  Temporary = "temporary",
}
