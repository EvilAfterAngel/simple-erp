// app\(protected)\Sale\transferdailycash\actions\schemas.ts
import { z } from 'zod';

export const createCashToCentralTransferSchema = z.object({
  branch_name: z.string().min(1, "Branch name is required"),
  user: z.number().int().positive("User ID is required"),
  amount: z.number().positive("Amount must be positive"),
  from_account: z.object({
    account_type: z.literal('Cash')
  }),
  to_account: z.object({
    account_type: z.literal('Central Cash'),
    account_name: z.string().min(1, "Central Cash account name is required")
  }),
  notes: z.string().optional(),
});

export type CreateCashToCentralTransferPayload = z.infer<typeof createCashToCentralTransferSchema>;