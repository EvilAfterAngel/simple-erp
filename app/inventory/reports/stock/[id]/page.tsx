// app/inventory/reports/[id]/page.tsx
'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import * as Actions from '@/app/inventory/reports/actions/reports';
import * as T from '@/app/inventory/reports/types/ReportTypes';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

function StockReportDetailPage() {
    const params = useParams(); // Get the 'id' from the URL
    const { id } = params; // Extract the ID
    const [report, setReport] = useState<T.StockReport | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function loadReport() {
            if (!id || typeof id !== 'string') return; // Wait for id to be valid

            setLoading(true);
            setError(null);

            try {
                const reportId = parseInt(id, 10); // Parse id to number
                const data = await Actions.getStockReport(reportId);
                setReport(data);
            } catch (e: any) {
                setError(e.message || 'Failed to load stock report.');
            } finally {
                setLoading(false);
            }
        }

        loadReport();
    }, [id]); // Re-run effect when 'id' changes

    if (loading) {
        return (
            <div className="flex items-center justify-center h-48">
                <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                <p>Loading Stock Report Details...</p>
            </div>
        );
    }

    if (error) {
        return <div className="text-red-500">Error: {error}</div>;
    }

    if (!report) {
        return <div className="text-red-500">Report not found.</div>;
    }

    const reportDate = report.report_date; // Get the report date
    const formattedDate = reportDate ? new Date(reportDate).toLocaleDateString() : 'Invalid Date';

    return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Stock Report #{report.id}</CardTitle>
          <p className="text-gray-500">Date: {formattedDate}</p>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Warehouse
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Quantity
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {report.items.map((item, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {item.product_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {item.warehouse_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {item.quantity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default StockReportDetailPage;