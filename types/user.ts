// src/types/user.ts
import { Branch } from "./inventory"; // Assuming you have these
import { Department } from "./inventory"; // Assuming you have these
import { Group } from "./groupsAndpermissions"; // Assuming you have this

export interface User {
  basic_salary: number;
  id: number;
  full_name: string;
  image?: string | File | null;
  avatar?: string | null;
  email: string;
  first_name: string;
  last_name: string;
  is_active?: boolean;
  is_staff?: boolean;
  groups: number[] | Group[];
  branch?: Branch;
  department?: Department;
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
  password?: string; // Note:  You might *not* want this in your main User type used throughout the app.  See note below.
}

// Types for specific use-cases, re-using parts of the User interface:

export interface ChangePasswordData {
  old_password: string;
  new_password: string;
}

export interface UserProfile extends User {
  phone_number?: string; // Renamed for consistency (already in User)
  address?: string;     // (already in User)
}

// Example of a response type from an API endpoint:
export interface UserProfileResponse {
  is_manager: string;
  is_staff: string;
  groups: string;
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

// You *might* use this for creating users, where the password is required:
export interface UserWithPassword extends User {
  password: string;
}

// ... other related interfaces (UserUpdateFormProps, UpdatedUser, NavUserProps) ...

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