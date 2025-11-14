// app/Inventory/reports/product-performance/page.tsx

'use client';

import React, { useState, useEffect } from 'react';
import * as Actions from '@/app/(protected)/Inventory/reports/actions/reports';
import { generateProductPerformanceReport } from '@/app/(protected)/Inventory/reports/actions/reports';
import * as T from '@/app/(protected)/Inventory/reports/types/ReportTypes';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow,} from "@/components/ui/table";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatDateTime } from '@/lib/utils/utils';

function ProductPerformanceReportPage() {
  const [reports, setReports] = useState<T.ProductPerformanceReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [params, setParams] = useState(new URLSearchParams(''));
  const columns = [
    { key: 'product_name', label: 'Product Name' },
    { key: 'product_sku', label: 'Product SKU' },
    { key: 'total_units_sold', label: 'Total Units Sold' },
    { key: 'total_units_returned_by_customer', label: 'Total Units Returned' },
    { key: 'total_units_exchanged_by_customer', label: 'Total Units Exchanged' },
    { key: 'report_date', label: 'Report Date' },
  ];

  useEffect(() => {
    async function loadReports() {
      setLoading(true);
      setError(null);
      try {
        const data = await Actions.getProductPerformanceReports(params);
        console.log("API Data:", data);
        const reportsWithProductInfo = data.results.map(report => ({
          ...report,
          product_name: `Product ID ${report.product}`,
          product_sku: `SKU for Product ID ${report.product}`,
        }));
        setReports(reportsWithProductInfo);
      } catch (e: any) {
        setError(e.message || 'Failed to load product performance reports.');
      } finally {
        setLoading(false);
      }
    }

    loadReports();
  }, [params]);
  const handleSearch = (searchTerm: string) => {
    setSearch(searchTerm);
    if (searchTerm) {
      setParams(new URLSearchParams({ search: searchTerm }));
    } else {
      setParams(new URLSearchParams(''));
    }
  };
  const handleGenerateReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateProductPerformanceReport();
      if (result.success) {
        toast.success("Product performance report generated successfully!", {
          description: result.message,
        });
        setParams(new URLSearchParams(''));
      } else {
        toast.error("Failed to generate product performance report.", {
          description: result.message || 'An unexpected error occurred.',
        });
      }
    } catch (e: any) {
      toast.error("Failed to generate product performance reports.", {
        description: e.message || 'An unexpected error occurred.',
      });
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Product Performance Reports</h1>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <Input
          type="text"
          placeholder="Search by Product Name or SKU"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          className="max-w-sm"
        />
        <Button onClick={handleGenerateReport} disabled={loading}>
          {loading ? (
            <>
              Generating...
              <Loader2 className="ml-2 h-4 w-4 animate-spin" />
            </>
          ) : (
            'Generate Report'
          )}
        </Button>
      </div>
      <Card className="rounded-md border">
        <CardHeader>
          <CardTitle>Product Performance Report Data</CardTitle>
          <CardDescription>
            Here you can view and manage product performance report data.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading && reports.length === 0 ? (
            <div className="flex items-center justify-center h-48">
              <Loader2 className="mr-2 h-6 w-6 animate-spin" />
              <p>Loading Product Performance Reports...</p>
            </div>
          ) : error ? (
            <div className="text-red-500">{error}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  {columns.map(column => (
                    <TableHead key={column.key}>{column.label}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.length > 0 ? (
                  reports.map(report => (
                    <TableRow key={report.id}>
                      {columns.map(column => {
                        let value = report[column.key as keyof T.ProductPerformanceReport];
                        if (column.key === 'report_date') {
                          value = formatDateTime(String(value));
                        }
                         return (
                            <TableCell key={column.key}>
                                {value}
                            </TableCell>
                        );
                      })}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="text-center">
                      No reports found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
export default ProductPerformanceReportPage;