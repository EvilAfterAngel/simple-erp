// app/(protected)/Sale/CustomerFollowUp/components/columns.tsx

import { ColumnDef } from '@tanstack/react-table';
import { CustomerFollowUp } from '../actions/followupActions';
import { Button } from '@/components/ui/button';
import { ArrowUpDown, MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge'; // Assuming a Badge component
import { Checkbox } from '@/components/ui/checkbox'; // Assuming a Checkbox component

export const columns = (
  onMarkCompleted: (id: number) => void,
  onDelete: (id: number) => void,
  onReschedule: (followUp: CustomerFollowUp) => void
): ColumnDef<CustomerFollowUp>[] => [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'customer_name',
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        Customer
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => row.getValue('customer_name'),
  },
  {
    accessorKey: 'invoice_number',
    header: 'Invoice #',
    cell: ({ row }) => row.getValue('invoice_number') || 'N/A',
  },
  {
    accessorKey: 'followup_date',
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
      >
        Follow-Up Date
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const date = new Date(row.getValue('followup_date'));
      return date.toLocaleDateString();
    },
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = row.getValue('status');
      let variant: 'default' | 'secondary' | 'outline' | 'destructive' | null = null;
      switch (status) {
        case 'PENDING':
          variant = 'secondary';
          break;
        case 'COMPLETED':
          variant = 'default'; // Or 'success' if you have one
          break;
        case 'RESCHEDULED':
          variant = 'outline';
          break;
        case 'CANCELLED':
          variant = 'destructive';
          break;
        default:
          variant = null;
      }
      return <Badge variant={variant as any}>{String(status)}</Badge>;
    },
  },
  {
    accessorKey: 'satisfaction_level',
    header: 'Satisfaction',
    cell: ({ row }) => row.getValue('satisfaction_level'),
  },
  {
    accessorKey: 'request_recontact',
    header: 'Recontact?',
    cell: ({ row }) => (row.getValue('request_recontact') ? 'Yes' : 'No'),
  },
  {
    id: 'actions',
    enableHiding: false,
    cell: ({ row }) => {
      const followUp = row.original;

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            {followUp.status === 'PENDING' && (
              <DropdownMenuItem onClick={() => onMarkCompleted(followUp.id)}>
                Mark Completed
              </DropdownMenuItem>
            )}
            {followUp.status !== 'COMPLETED' && (
              <DropdownMenuItem onClick={() => onReschedule(followUp)}>
                Reschedule
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onDelete(followUp.id)} className="text-red-600">
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];