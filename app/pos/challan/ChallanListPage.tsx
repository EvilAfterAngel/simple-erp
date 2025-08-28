import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Eye, Truck } from 'lucide-react';
import { getChallans } from './actions/challanActions';
import { formatDate } from '@/lib/utils/utils';
import { Badge } from '@/components/ui/badge';
import { ChallanStatus } from './types/challanTypes';
import { cn } from "@/lib/utils";

// Helper to determine badge color based on status
const getStatusBadgeClasses = (status: ChallanStatus) => {
  switch (status) {
    case 'delivered':
      return 'bg-green-100 text-green-800 border-green-200 hover:bg-green-200';
    case 'in_progress':
      return 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200';
    case 'booking':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-200';
    case 'returned':
    case 'exchanged':
      return 'bg-red-100 text-red-800 border-red-200 hover:bg-red-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200';
  }
};

const ChallanListPage = async () => {
  const challanResponse = await getChallans();
  const challans = challanResponse.results;

  // Since the challan object doesn't have invoice/customer names,
  // we would typically make another call or adjust the backend serializer.
  // For now, we will link by ID. In a real app, you'd fetch related invoice data.

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center">
          <Truck className="mr-3 h-8 w-8" />
          Delivery Challans
        </h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>All Deliveries</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Challan ID</TableHead>
                <TableHead>Invoice ID</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Delivery Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {challans.length > 0 ? (
                challans.map((challan) => (
                  <TableRow key={challan.id}>
                    <TableCell className="font-medium">CH-{challan.id}</TableCell>
                    <TableCell>
                      <Link href={`/pos/invoice/${challan.invoice}`} className="text-blue-600 hover:underline">
                        INV-{challan.invoice}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("capitalize", getStatusBadgeClasses(challan.status))}>
                        {challan.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {challan.delivery_date ? formatDate(challan.delivery_date) : 'N/A'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/pos/challan/${challan.id}`}>
                          <Eye className="mr-2 h-4 w-4" />
                          View & Process
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center h-24">
                    No challans found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default ChallanListPage;