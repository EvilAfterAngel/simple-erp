// app\(protected)\Sale\dailyreports\pettycashreport\pettycashreport.tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Download, Search, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { getPettyCashReportByDate, getPettyCashExpenses } from '../actions/pettyCashreportActions';
import { PettyCashReport, Expense } from '../types/pettycashreportTypes';
import { formatCurrency } from '@/lib/utils/utils';
import { useAuth } from '@/context/AuthContext';

export default function PettyCashReportPage() {
  const { user } = useAuth(); // ✅ Get user from auth context
  
  // Auto-select today's date
  const [date, setDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<PettyCashReport | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [searchTerm, setSearchTerm] = useState('');

  // ✅ AUTO-FETCH WHEN DATE OR USER CHANGES
  useEffect(() => {
    const fetchReportData = async () => {
      // Don't fetch if no user or no branch
      if (!user?.branch?.id) {
        console.warn('No branch assigned to user');
        return;
      }

      setLoading(true);
      try {
        const formattedDate = format(date, 'yyyy-MM-dd');
        
        // ✅ Use user's branch automatically
        const reportData = await getPettyCashReportByDate(user.branch.id, formattedDate);
        setReport(reportData);

        // Fetch expenses for the same date and branch
        const expensesData = await getPettyCashExpenses(
          formattedDate,
          formattedDate,
          user.branch.id, // ✅ Filter by user's branch
          1,
          50
        );
        setExpenses(expensesData.results || []);

      } catch (error) {
        console.error('Error fetching petty cash data:', error);
      } finally {
        setLoading(false);
      }
    };

    // Add a small delay to prevent rapid firing
    const timer = setTimeout(() => {
      fetchReportData();
    }, 300);

    return () => clearTimeout(timer);
  }, [date, user]); // ✅ Auto-fetch when date or user changes

  const handleDateChange = (newDate: Date | undefined) => {
    if (newDate) {
      setDate(newDate);
    }
  };

  const handleRefresh = () => {
    // Simply trigger the useEffect again
    setLoading(true);
    const timer = setTimeout(() => {
      setLoading(false);
    }, 100);
    return () => clearTimeout(timer);
  };

  const handleExport = () => {
    console.log('Exporting data...');
  };

  // Filter expenses based on search term
  const filteredExpenses = useMemo(() => {
    if (!searchTerm.trim()) return expenses;
    
    return expenses.filter(expense =>
      expense.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      expense.notes?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [expenses, searchTerm]);

  // Show loading if no user branch
  if (!user?.branch?.id) {
    return (
      <div className="container mx-auto p-4 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Petty Cash Report</h1>
            <p className="text-gray-500">Track and manage petty cash expenses</p>
          </div>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <RefreshCw className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No Branch Assigned</h3>
            <p className="text-muted-foreground">
              Your account is not assigned to any branch. Please contact your administrator.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Petty Cash Report</h1>
          <p className="text-gray-500">
            Viewing reports for: <span className="font-semibold text-primary">{user.branch.name}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          <Button onClick={handleRefresh} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Simple Date Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Select Date</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="space-y-2 flex-1">
              <Label>Report Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, 'PPP') : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={handleDateChange}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            {loading && (
              <div className="flex items-center">
                <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                <span className="text-sm text-muted-foreground">Loading report...</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Search Expenses */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
        <Input
          placeholder="Search expenses by name or notes..."
          className="pl-10"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          disabled={expenses.length === 0}
        />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-3">
          <TabsTrigger value="overview">Daily Overview</TabsTrigger>
          <TabsTrigger value="account">Account Details</TabsTrigger>
          <TabsTrigger value="expenses">Expenses</TabsTrigger>
        </TabsList>

        {/* Daily Overview Tab */}
        <TabsContent value="overview">
          {loading ? (
            <Card>
              <CardContent className="flex justify-center p-8">
                <RefreshCw className="h-8 w-8 animate-spin" />
              </CardContent>
            </Card>
          ) : report ? (
            <div className="space-y-6">
              {/* Summary Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Daily Summary - {user.branch.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <p className="text-sm text-gray-500">Opening Balance</p>
                      <p className="text-2xl font-bold">
                        {formatCurrency(report.accounts[0]?.opening_balance || 0)}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm text-gray-500">Closing Balance</p>
                      <p className="text-2xl font-bold text-green-600">
                        {formatCurrency(report.summary.total_balance)}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm text-gray-500">Total Expenses</p>
                      <p className="text-2xl font-bold text-red-600">
                        {formatCurrency(report.summary.total_expenses_today)}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm text-gray-500">Expense Count</p>
                      <p className="text-2xl font-bold">
                        {report.summary.total_accounts}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Account Status */}
              <Card>
                <CardHeader>
                  <CardTitle>Account Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-semibold">Current Balance</p>
                      <p className="text-3xl font-bold mt-2">
                        {formatCurrency(report.summary.total_balance)}
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        As of {format(date, 'MMMM dd, yyyy')}
                      </p>
                    </div>
                    <div>
                      <Badge
                        variant={
                          report.summary.total_balance < 50
                            ? 'destructive'
                            : report.summary.total_balance < 100
                            ? 'secondary'
                            : 'default'
                        }
                        className="text-lg px-4 py-2"
                      >
                        {report.summary.total_balance < 50
                          ? 'LOW BALANCE'
                          : report.summary.total_balance < 100
                          ? 'MODERATE'
                          : 'HEALTHY'}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                  <CalendarIcon className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">No Data Available</h3>
                <p className="text-muted-foreground">
                  No petty cash data found for {format(date, 'MMMM dd, yyyy')}
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Account Details Tab */}
        <TabsContent value="account">
          {loading ? (
            <Card>
              <CardContent className="flex justify-center p-8">
                <RefreshCw className="h-8 w-8 animate-spin" />
              </CardContent>
            </Card>
          ) : report && report.accounts.length > 0 ? (
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Account Details - {report.accounts[0].branch_name}</CardTitle>
                  <Badge variant="outline">
                    Balance: {formatCurrency(report.accounts[0].closing_balance || 0)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="space-y-1">
                    <p className="text-sm text-gray-500">Opening Balance</p>
                    <p className="text-lg font-semibold">
                      {formatCurrency(report.accounts[0].opening_balance || 0)}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-500">Total Expenses</p>
                    <p className="text-lg font-semibold text-red-600">
                      {formatCurrency(
                        report.accounts[0].expenses.reduce((sum, exp) => sum + exp.amount, 0)
                      )}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-500">Closing Balance</p>
                    <p className="text-lg font-semibold text-green-600">
                      {formatCurrency(report.accounts[0].closing_balance || 0)}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-500">Expense Count</p>
                    <p className="text-lg font-semibold">
                      {report.accounts[0].expenses.length}
                    </p>
                  </div>
                </div>

                {report.accounts[0].expenses.length > 0 ? (
                  <>
                    <Separator className="my-4" />
                    <h4 className="font-semibold mb-3">Expenses for {format(date, 'MMMM dd, yyyy')}</h4>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Notes</TableHead>
                          <TableHead>Time</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {report.accounts[0].expenses.map((expense) => (
                          <TableRow key={expense.id}>
                            <TableCell className="font-medium">
                              {expense.name}
                            </TableCell>
                            <TableCell className="text-red-600 font-semibold">
                              {formatCurrency(expense.amount)}
                            </TableCell>
                            <TableCell>
                              {expense.notes || 'No notes'}
                            </TableCell>
                            <TableCell className="text-sm text-gray-500">
                              {format(new Date(expense.pettycash_created_at || expense.date), 'h:mm a')}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </>
                ) : (
                  <p className="text-gray-500 text-center py-4">
                    No expenses recorded for today
                  </p>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex justify-center p-8">
                <p className="text-gray-500">No account data found</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Expenses Tab */}
        <TabsContent value="expenses">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>
                  Expenses - {format(date, 'MMMM dd, yyyy')}
                </CardTitle>
                <p className="text-sm text-gray-500">
                  {filteredExpenses.length} expense{filteredExpenses.length !== 1 ? 's' : ''}
                </p>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex justify-center p-8">
                  <RefreshCw className="h-8 w-8 animate-spin" />
                </div>
              ) : filteredExpenses.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Created By</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredExpenses.map((expense) => (
                      <TableRow key={expense.id}>
                        <TableCell className="font-medium">
                          {expense.name}
                        </TableCell>
                        <TableCell className="text-red-600 font-semibold">
                          {formatCurrency(expense.amount)}
                        </TableCell>
                        <TableCell>
                          {expense.notes || 'No notes'}
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {format(new Date(expense.pettycash_created_at || expense.date), 'h:mm a')}
                        </TableCell>
                        <TableCell>
                          {expense.created_by_email?.split('@')[0] || 'System'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center p-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
                    <Search className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-gray-500">
                    {searchTerm 
                      ? 'No expenses match your search' 
                      : 'No expenses found for this date'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}