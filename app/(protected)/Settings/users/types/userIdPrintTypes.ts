// interfaces/userTypes.ts
import { z } from 'zod';
export interface PrintBranch {
  id: number;
  name: string;
  address: string;
}

export interface PrintDepartment {
  id: number;
  department_name: string;
}

export type PrintProfile = z.infer<typeof profileImageApiSchema>;

export interface PrintUserProfile {
  id: number;
  email: string;
  full_name: string;
  emp_id: string;
  branch: PrintBranch;
  department: PrintDepartment;
  profile: PrintProfile;
}

export interface PrintOrganization {
  id: number;
  name: string;
  logo: string;
}

export interface UserIdPrintData {
  organization: PrintOrganization;
  user: PrintUserProfile;
  qrCodeUrl?: string;
}
export const profileImageApiSchema = z.object({
    image: z.string().url().nullable(),
});
export type ProfileImage = z.infer<typeof profileImageApiSchema>;

export const userIDPrintApiSchema = z.object({
    id: z.number(),
    email: z.string().email(),
    full_name: z.string(),
    emp_id: z.string(),
    branch: z.object({
        id: z.number(),
        name: z.string(),
        address: z.string().nullable(),
    }),
    department: z.object({
        id: z.number(),
        department_name: z.string(),
    }),
    profile: profileImageApiSchema,
});
export type UserIDPrintProfile = z.infer<typeof userIDPrintApiSchema>;