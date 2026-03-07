// app\(protected)\HR\payroll-management\components\BulkOperationsPanel.tsx
'use client';

import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Loader2, Check, X, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import * as T from '../types/payroll-types';
import {
  getPayrollPeriods,
  getActiveEmployees,
  getPayslips,
  bulkGeneratePayroll,
  bulkMarkAsPaid,
  bulkDeletePayslips,
  getPaymentBankAccounts,
} from '../actions/payroll-actions';

interface BulkOperationsPanelProps {
  onComplete?: () => void;
}

export function BulkOperationsPanel({ onComplete }: BulkOperationsPanelProps) {
  const [state, setState] = useState<T.BulkOperationState>({
    operationType: 'generate',
    selectedPeriodId: null,
    selectedEmployeeIds: [],
    selectedPayslipIds: [],
    bankAccountId: null,
    paymentDate: new Date().toISOString().split('T')[0],
    isLoading: false,
    error: null,
    successMessage: null,
  });

  const [periods, setPeriods] = useState<T.PayrollPeriod[]>([]);
  const [employees, setEmployees] = useState<T.Employee[]>([]);
  const [payslips, setPayslips] = useState<T.Payslip[]>([]);
  const [bankAccounts, setBankAccounts] = useState<T.BankAccount[]>([]);
  const [results, setResults] = useState<T.BulkOperationResult | null>(null);

  // Fetch data on load
  useEffect(() => {
    fetchInitialData();
  }, []);

  // Fetch payslips when period changes
  useEffect(() => {
    if (state.selectedPeriodId) {
      fetchPayslips();
    }
  }, [state.selectedPeriodId, state.operationType]);

  const fetchInitialData = async () => {
    try {
      const [periodsData, employeesData, accountsData] = await Promise.all([
        getPayrollPeriods(),
        getActiveEmployees(),
        getPaymentBankAccounts(),
      ]);

      setPeriods(periodsData.results || []);
      setEmployees(employeesData);
      setBankAccounts(accountsData);
    } catch (error) {
      setState(prev => ({ ...prev, error: 'Failed to load initial data' }));
    }
  };

  const fetchPayslips = async () => {
    if (!state.selectedPeriodId) return;

    try {
      // Use string literal types instead of PayslipStatus type
      let statusFilter: 'GENERATED' | undefined;
      
      if (state.operationType === 'pay') {
        statusFilter = 'GENERATED';
      } else if (state.operationType === 'delete') {
        statusFilter = 'GENERATED';
      }

      const queryParams: T.FilterParams = {
        period: state.selectedPeriodId,
        ...(statusFilter && { status: statusFilter }),
      };

      const response = await getPayslips(queryParams);
      setPayslips(response.results || []);
      // Reset selections when payslips change
      setState(prev => ({ ...prev, selectedPayslipIds: [] }));
    } catch (error) {
      console.error('Error fetching payslips:', error);
    }
  };

  const handleOperationTypeChange = (type: T.BulkOperationState['operationType']) => {
    setState(prev => ({
      ...prev,
      operationType: type,
      selectedEmployeeIds: [],
      selectedPayslipIds: [],
      error: null,
      successMessage: null,
    }));
    setResults(null);
  };

  const handleExecuteOperation = async () => {
    if (!state.selectedPeriodId) {
      setState(prev => ({ ...prev, error: 'Please select a payroll period' }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null, successMessage: null }));
    setResults(null);

    try {
      let result: any;

      switch (state.operationType) {
        case 'generate':
          if (state.selectedEmployeeIds.length === 0) {
            throw new Error('Please select at least one employee');
          }
          result = await bulkGeneratePayroll({
            period_id: state.selectedPeriodId,
            employee_ids: state.selectedEmployeeIds,
          });
          break;

        case 'pay':
          if (state.selectedPayslipIds.length === 0) {
            throw new Error('Please select at least one payslip to pay');
          }
          if (!state.bankAccountId) {
            throw new Error('Please select a bank account');
          }
          result = await bulkMarkAsPaid({
            payslip_ids: state.selectedPayslipIds,
            bank_account_id: state.bankAccountId,
            payment_date: state.paymentDate,
          });
          break;

        case 'delete':
          if (state.selectedPayslipIds.length === 0) {
            throw new Error('Please select at least one payslip to delete');
          }
          result = await bulkDeletePayslips({
            payslip_ids: state.selectedPayslipIds,
          });
          break;

        default:
          throw new Error('Invalid operation type');
      }

      setResults(result);
      setState(prev => ({
        ...prev,
        successMessage: `Operation completed successfully`,
        selectedEmployeeIds: [],
        selectedPayslipIds: [],
      }));

      // Refresh data
      await fetchPayslips();
      if (onComplete) onComplete();

    } catch (error: any) {
      setState(prev => ({ 
        ...prev, 
        error: error.message || 'Operation failed' 
      }));
    } finally {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const getOperationTitle = () => {
    switch (state.operationType) {
      case 'generate': return 'Generate Payroll';
      case 'pay': return 'Bulk Payment';
      case 'delete': return 'Delete Payslips';
      case 'report': return 'Generate Reports';
      default: return 'Bulk Operations';
    }
  };

  const toggleAllEmployees = (checked: boolean) => {
    setState(prev => ({
      ...prev,
      selectedEmployeeIds: checked ? employees.map(emp => emp.id) : []
    }));
  };

  const toggleAllPayslips = (checked: boolean) => {
    setState(prev => ({
      ...prev,
      selectedPayslipIds: checked ? payslips.map(p => p.id) : []
    }));
  };

  const getStatusBadgeVariant = (status: T.Payslip['status']) => {
    switch (status) {
      case 'PAID': return 'default';
      case 'GENERATED': return 'secondary';
      default: return 'outline';
    }
  };

  const getStatusDisplay = (status: T.Payslip['status']) => {
    switch (status) {
      case 'GENERATED': return 'Generated';
      case 'PAID': return 'Paid';
      case 'PENDING': return 'Pending';
      case 'CANCELED': return 'Canceled';
      default: return status;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{getOperationTitle()}</CardTitle>
          <CardDescription>
            Perform bulk operations on payroll data
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Operation Type Selection */}
          <div className="flex gap-2 mb-6">
            {(['generate', 'pay', 'delete'] as const).map((type) => (
              <Button
                key={type}
                variant={state.operationType === type ? "default" : "outline"}
                onClick={() => handleOperationTypeChange(type)}
                className="capitalize"
              >
                {type}
              </Button>
            ))}
          </div>

          {/* Period Selection */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">
              Payroll Period *
            </label>
            <Select
              value={state.selectedPeriodId?.toString() || ''}
              onValueChange={(value) => 
                setState(prev => ({ ...prev, selectedPeriodId: parseInt(value) }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select period" />
              </SelectTrigger>
              <SelectContent>
                {periods.map((period) => (
                  <SelectItem key={period.id} value={period.id.toString()}>
                    {period.name} {period.is_locked && '🔒'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Employee Selection (for generate) */}
          {state.operationType === 'generate' && (
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium">
                  Select Employees ({state.selectedEmployeeIds.length} selected)
                </label>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="select-all-employees"
                    checked={
                      state.selectedEmployeeIds.length > 0 && 
                      state.selectedEmployeeIds.length === employees.length
                    }
                    onCheckedChange={(checked) => 
                      toggleAllEmployees(checked === true)
                    }
                  />
                  <label htmlFor="select-all-employees" className="text-sm">
                    Select All
                  </label>
                </div>
              </div>
              <ScrollArea className="h-48 border rounded-md p-2">
                {employees.map((employee) => (
                  <div key={employee.id} className="flex items-center gap-2 py-2">
                    <Checkbox
                      checked={state.selectedEmployeeIds.includes(employee.id)}
                      onCheckedChange={(checked) => {
                        setState(prev => ({
                          ...prev,
                          selectedEmployeeIds: checked
                            ? [...prev.selectedEmployeeIds, employee.id]
                            : prev.selectedEmployeeIds.filter(id => id !== employee.id)
                        }));
                      }}
                    />
                    <span>{employee.full_name}</span>
                    <Badge variant="outline" className="ml-auto">
                      {employee.emp_id}
                    </Badge>
                  </div>
                ))}
              </ScrollArea>
            </div>
          )}

          {/* Payslip Selection (for pay/delete) */}
          {(state.operationType === 'pay' || state.operationType === 'delete') && (
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium">
                  Select Payslips ({state.selectedPayslipIds.length} selected)
                </label>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="select-all-payslips"
                    checked={
                      state.selectedPayslipIds.length > 0 && 
                      state.selectedPayslipIds.length === payslips.length
                    }
                    onCheckedChange={(checked) => 
                      toggleAllPayslips(checked === true)
                    }
                  />
                  <label htmlFor="select-all-payslips" className="text-sm">
                    Select All
                  </label>
                </div>
              </div>
              <ScrollArea className="h-48 border rounded-md p-2">
                {payslips.length === 0 ? (
                  <div className="text-center py-4 text-muted-foreground">
                    No {state.operationType === 'pay' ? 'GENERATED' : ''} payslips found for this period
                  </div>
                ) : (
                  payslips.map((payslip) => (
                    <div key={payslip.id} className="flex items-center gap-2 py-2">
                      <Checkbox
                        checked={state.selectedPayslipIds.includes(payslip.id)}
                        onCheckedChange={(checked) => {
                          setState(prev => ({
                            ...prev,
                            selectedPayslipIds: checked
                              ? [...prev.selectedPayslipIds, payslip.id]
                              : prev.selectedPayslipIds.filter(id => id !== payslip.id)
                          }));
                        }}
                      />
                      <div className="flex-1">
                        <div className="font-medium">{payslip.employee?.full_name}</div>
                        <div className="text-sm text-muted-foreground">
                          Net Pay: ${parseFloat(payslip.net_pay).toFixed(2)}
                        </div>
                      </div>
                      <Badge variant={getStatusBadgeVariant(payslip.status)}>
                        {getStatusDisplay(payslip.status)}
                      </Badge>
                    </div>
                  ))
                )}
              </ScrollArea>
            </div>
          )}

          {/* Bank Account Selection (for payment) */}
          {state.operationType === 'pay' && (
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">
                Bank Account *
              </label>
              <Select
                value={state.bankAccountId?.toString() || ''}
                onValueChange={(value) => 
                  setState(prev => ({ ...prev, bankAccountId: parseInt(value) }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select bank account" />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((account) => (
                    <SelectItem key={account.id} value={account.id.toString()}>
                      {account.account_name} - ${parseFloat(account.balance).toFixed(2)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Payment Date (for payment) */}
          {state.operationType === 'pay' && (
            <div className="mb-6">
              <label className="block text-sm font-medium mb-2">
                Payment Date *
              </label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !state.paymentDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {state.paymentDate ? (
                      format(new Date(state.paymentDate), "PPP")
                    ) : (
                      <span>Pick a date</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={new Date(state.paymentDate)}
                    onSelect={(date) => 
                      setState(prev => ({ 
                        ...prev, 
                        paymentDate: date ? format(date, 'yyyy-MM-dd') : prev.paymentDate 
                      }))
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          )}

          {/* Execute Button */}
          <Button
            onClick={handleExecuteOperation}
            disabled={
              state.isLoading ||
              !state.selectedPeriodId ||
              (state.operationType === 'generate' && state.selectedEmployeeIds.length === 0) ||
              (state.operationType === 'pay' && (state.selectedPayslipIds.length === 0 || !state.bankAccountId)) ||
              (state.operationType === 'delete' && state.selectedPayslipIds.length === 0)
            }
            className="w-full"
          >
            {state.isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {state.isLoading ? 'Processing...' : `Execute ${getOperationTitle()}`}
          </Button>

          {/* Error/Success Messages */}
          {state.error && (
            <Alert variant="destructive" className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}

          {state.successMessage && (
            <Alert className="mt-4">
              <Check className="h-4 w-4" />
              <AlertDescription>{state.successMessage}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Results Display */}
      {results && (
        <Card>
          <CardHeader>
            <CardTitle>Operation Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold mb-2 text-green-600 flex items-center gap-2">
                  <Check className="h-4 w-4" />
                  Successful ({results.success.length})
                </h3>
                <ScrollArea className="h-48">
                  {results.success.map((item) => (
                    <div key={item.id} className="py-1">
                      <div className="flex items-center justify-between">
                        <span>{item.name}</span>
                        {item.amount && (
                          <Badge variant="outline" className="bg-green-50">
                            ${item.amount}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </ScrollArea>
              </div>
              
              <div>
                <h3 className="font-semibold mb-2 text-red-600 flex items-center gap-2">
                  <X className="h-4 w-4" />
                  Failed ({results.failed.length})
                </h3>
                <ScrollArea className="h-48">
                  {results.failed.map((item) => (
                    <div key={item.id} className="py-1 border-b">
                      <div className="font-medium">{item.name}</div>
                      <div className="text-sm text-red-500">{item.error}</div>
                    </div>
                  ))}
                </ScrollArea>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {state.operationType === 'generate' 
                ? state.selectedEmployeeIds.length
                : state.selectedPayslipIds.length}
            </div>
            <p className="text-sm text-muted-foreground">
              Selected {state.operationType === 'generate' ? 'Employees' : 'Payslips'}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {payslips.length}
            </div>
            <p className="text-sm text-muted-foreground">
              {state.operationType === 'generate' ? 'Existing Payslips' : 'Available Payslips'}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {state.operationType === 'pay' && state.selectedPayslipIds.length > 0
                ? `$${payslips
                    .filter(p => state.selectedPayslipIds.includes(p.id))
                    .reduce((sum, p) => sum + parseFloat(p.net_pay), 0)
                    .toFixed(2)}`
                : '-'}
            </div>
            <p className="text-sm text-muted-foreground">
              Total Amount
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}