// app/(protected)/Sale/CustomerFollowUp/components/columns.tsx

'use client';

import { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal, ArrowUpDown, CheckCircle, Trash2, CalendarClock, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { CustomerFollowUp } from '../actions/followupActions';
import { useAuth } from "@/context/AuthContext"; // Import the permissions hook

// This function defines and uses the permissions based on the 'can' hook context
export const columns = (
  handleMarkCompleted: (id: number) => void,
  handleDelete: (id: number) => void,
  handleRescheduleClick: (followUp: CustomerFollowUp) => void
): ColumnDef<CustomerFollowUp>[] => {
  
  // ActionCell component wraps the logic to access useAuth hook
  const ActionCell: React.FC<{ row: { original: CustomerFollowUp } }> = ({ row }) => {
    const followUp = row.original;
    
    // --- PERMISSIONS LOGIC using useAuth ---
    const { can } = useAuth();
    
    // Based on typical CRUD permissions mapped in AuthContext:
    // 'change' covers modification (Mark Completed, Reschedule)
    const canEdit = can('change'); 
    // 'delete' covers deletion
    const canDelete = can('delete');
    // --- END PERMISSIONS LOGIC ---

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
          <DropdownMenuSeparator />
          
          {/* Mark Completed and Reschedule require 'change' permission */}
          {canEdit && (
            <>
              <DropdownMenuItem onClick={() => handleMarkCompleted(followUp.id)}>
                <CheckCircle className="mr-2 h-4 w-4" />
                Mark Completed
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleRescheduleClick(followUp)}>
                <CalendarClock className="mr-2 h-4 w-4" />
                Reschedule
              </DropdownMenuItem>
            </>
          )}
          
          {/* Delete requires 'delete' permission */}
          {canDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-red-600 focus:text-red-600"
                onClick={() => handleDelete(followUp.id)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  return [
    {
      accessorKey: 'customer_name',
      header: 'Customer',
    },
    {
      accessorKey: 'followup_date',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Follow-up Date
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const status = row.getValue('status') as string;
        let variant: "default" | "secondary" | "destructive" | "outline" = 'outline';
        
        switch (status) {
            case 'PENDING':
                variant = 'secondary';
                break;
            case 'COMPLETED':
                variant = 'default'; // Assuming default is green/primary for success state if configured that way, otherwise use 'success' if available, otherwise 'default' or 'outline'
                break;
            default:
                variant = 'outline';
        }
        
        return <Badge variant={variant}>{status}</Badge>;
      },
    },
    {
      accessorKey: 'assigned_to_name',
      header: 'Assigned To',
    },
    {
      accessorKey: 'notes',
      header: 'Notes',
    },
    {
      id: 'actions',
      cell: ActionCell,
    },
  ];
};