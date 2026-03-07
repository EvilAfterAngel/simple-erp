// app\(protected)\HR\payroll-management\BulkOperationsPage.tsx
'use client';
import React from 'react';
import { BulkOperationsPanel } from '../components/BulkOperationsPanel';
import { Card,CardContent,CardDescription,CardHeader,CardTitle,} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';


export default function BulkOperationsPage() {
  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Bulk Payroll Operations</h1>
        <p className="text-muted-foreground">
          Perform mass operations on payroll data including generation, payment, and deletion
        </p>
      </div>

      <Separator className="my-6" />

      <Tabs defaultValue="operations" className="space-y-4">
        <TabsList>
          <TabsTrigger value="operations">Bulk Operations</TabsTrigger>
          <TabsTrigger value="instructions">Instructions</TabsTrigger>
          <TabsTrigger value="history">Operation History</TabsTrigger>
        </TabsList>
        
        <TabsContent value="operations" className="space-y-4">
          <BulkOperationsPanel 
            onComplete={() => {
              // Refresh any parent data if needed
              console.log('Operation completed');
            }}
          />
        </TabsContent>
        
        <TabsContent value="instructions">
          <Card>
            <CardHeader>
              <CardTitle>How to Use Bulk Operations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold">Generate Payroll</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Select a payroll period</li>
                  <li>Choose employees (or select all)</li>
                  <li>Click "Execute Generate Payroll"</li>
                  <li>System will create payslips for selected employees</li>
                </ul>
              </div>
              
              <div>
                <h3 className="font-semibold">Bulk Payment</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Select a payroll period</li>
                  <li>Choose GENERATED payslips to pay</li>
                  <li>Select bank account with sufficient funds</li>
                  <li>Set payment date</li>
                  <li>Click "Execute Bulk Payment"</li>
                </ul>
              </div>
              
              <div>
                <h3 className="font-semibold">Delete Payslips</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Select a payroll period</li>
                  <li>Choose GENERATED payslips to delete</li>
                  <li>Only unpaid payslips can be deleted</li>
                  <li>Click "Execute Delete Payslips"</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Operation History</CardTitle>
              <CardDescription>
                Recent bulk operations performed
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Operation history feature coming soon. For now, check individual payslip status.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}