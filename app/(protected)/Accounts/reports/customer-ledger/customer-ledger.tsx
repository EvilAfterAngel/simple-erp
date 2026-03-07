// app/(protected)/Reports/customer-ledger/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Loader2, User, Calendar, Coins, AlertCircle, ArrowLeft, TrendingUp, TrendingDown, Search, Phone, MapPin, Mail, X, Download } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatCurrency, formatDate } from '@/lib/utils/utils';
import { getCustomerLedger } from "@/app/(protected)/Accounts/reports/actions/actions";
import { CustomerLedgerReport, ApiError } from '@/app/(protected)/Accounts/reports/types/Types';
import Link from 'next/link';
import { getCustomerById, getCustomers } from '../../../Sale/customers/actions/customers';
import { Customer } from '../../../Sale/customers/types/CustomerTypes';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

// Import permission components
import { useAuth } from '@/context/AuthContext';
import { Can } from '@/components/Can';

export interface LedgerDetailEntry {
  timestamp: string;
  reference_id: number;
  reference_type: string;
  transaction_type: 'purchased' | 'payment' | string;
  description: string;
  debit: string;
  credit: string;
  payment_details: {
    amount: number;
    method: string;
  } | null;
  running_balance: string;
  invoice_number: string;
  invoice_id: number;
  invoice_due_amount_at_time: string;
  total_invoice_amount: string | null;
  invoice_total_paid: string | null;
  po_number: string | null;
  po_id: number | null;
  po_due_amount_after_tx: string | null;
  linked_transaction_type: string | null;
}

export interface CustomerLedgerTransaction {
  transaction_id: number;
  transaction_date: string;
  transaction_type: 'Invoice' | 'Payment' | string;
  document_number: string;
  description: string;
  debit_amount: number;
  credit_amount: number;
  running_balance: number;
  invoice_number?: string;
}

export interface CustomerLedgerInfo {
  id: number;
  name: string;
  phone_number1: string;
  phone_number2: string | null;
  address: string;
  post_code: string | null;
  city: string | null;
  house_or_flat_no: string | null;
  customer_balance: string;
  total_purchased: string;
  total_paid: string;
  total_due: string;
  customer_created_at: string;
  is_active: boolean;
  created_by_email: string | null;
}

export interface LedgerSummary {
  start_date: string;
  end_date: string;
  opening_balance: number;
  current_balance: number;
  total_invoiced: number;
  total_payments: number;
  total_invoices: number;
  total_payment_transactions: number;
}

function transformLedgerDetails(apiData: CustomerLedgerReport, detailedCustomerInfo?: Customer): {
  summary: LedgerSummary;
  transactions: CustomerLedgerTransaction[];
  customerInfo: CustomerLedgerInfo;
} {
  const transactions: CustomerLedgerTransaction[] = apiData.ledger_details.map((entry) => ({
    transaction_id: entry.reference_id,
    transaction_date: entry.timestamp,
    transaction_type: entry.transaction_type === 'purchased' ? 'Invoice' : 
                     entry.transaction_type === 'payment' ? 'Payment' : entry.transaction_type,
    document_number: entry.invoice_number || `TX-${entry.reference_id}`,
    description: entry.description,
    debit_amount: parseFloat(entry.debit) || 0,
    credit_amount: parseFloat(entry.credit) || 0,
    running_balance: parseFloat(entry.running_balance) || 0,
    invoice_number: entry.invoice_number
  }));

  // Create summary
  const summary: LedgerSummary = {
    start_date: apiData.ledger_details.length > 0 
      ? apiData.ledger_details[0].timestamp 
      : new Date().toISOString(),
    end_date: apiData.ledger_details.length > 0 
      ? apiData.ledger_details[apiData.ledger_details.length - 1].timestamp 
      : new Date().toISOString(),
    opening_balance: apiData.ledger_details.length > 0 
      ? parseFloat(apiData.ledger_details[0].running_balance) - 
        (parseFloat(apiData.ledger_details[0].debit) - parseFloat(apiData.ledger_details[0].credit))
      : 0,
    current_balance: parseFloat(apiData.calculated_final_balance_from_ledger) || 0,
    total_invoiced: parseFloat(apiData.maintained_total_sales_amount) || 0,
    total_payments: parseFloat(apiData.maintained_total_paid_by_customer) || 0,
    total_invoices: apiData.ledger_details.filter(t => t.transaction_type === 'purchased').length,
    total_payment_transactions: apiData.ledger_details.filter(t => t.transaction_type === 'payment').length,
  };

  const customerInfo: CustomerLedgerInfo = detailedCustomerInfo ? {
    id: detailedCustomerInfo.id,
    name: detailedCustomerInfo.customer_name,
    phone_number1: detailedCustomerInfo.phone_number1,
    phone_number2: detailedCustomerInfo.phone_number2,
    address: detailedCustomerInfo.address,
    post_code: detailedCustomerInfo.post_code,
    city: detailedCustomerInfo.city,
    house_or_flat_no: detailedCustomerInfo.house_or_flat_no,
    customer_balance: detailedCustomerInfo.customer_balance,
    total_purchased: detailedCustomerInfo.total_purchased,
    total_paid: detailedCustomerInfo.total_paid,
    total_due: detailedCustomerInfo.total_due,
    customer_created_at: detailedCustomerInfo.customer_created_at,
    is_active: detailedCustomerInfo.is_active,
    created_by_email: detailedCustomerInfo.created_by_email,
  } : {
    id: apiData.customer_id,
    name: apiData.customer_name,
    phone_number1: '',
    phone_number2: null,
    address: '',
    post_code: null,
    city: null,
    house_or_flat_no: null,
    customer_balance: apiData.calculated_final_balance_from_ledger,
    total_purchased: apiData.maintained_total_sales_amount,
    total_paid: apiData.maintained_total_paid_by_customer,
    total_due: apiData.maintained_current_due_balance,
    customer_created_at: '',
    is_active: true,
    created_by_email: null,
  };

  return { summary, transactions, customerInfo };
}

const CustomerInfo = ({ customer }: { customer: CustomerLedgerInfo }) => {
  const fullAddress = () => {
    const parts = [];
    if (customer.address) parts.push(customer.address);
    if (customer.house_or_flat_no) parts.push(`House/Flat: ${customer.house_or_flat_no}`);
    if (customer.city) parts.push(customer.city);
    if (customer.post_code) parts.push(customer.post_code);
    return parts.length > 0 ? parts.join(', ') : 'N/A';
  };

  return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Customer Information
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <p className="text-sm font-medium text-muted-foreground">Customer Name</p>
                        <p className="text-lg font-semibold">{customer.name}</p>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-muted-foreground">Customer ID</p>
                        <p className="text-lg font-semibold">{customer.id}</p>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-muted-foreground">Primary Phone</p>
                        <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <p className="text-lg">{customer.phone_number1 || 'N/A'}</p>
                        </div>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-muted-foreground">Secondary Phone</p>
                        <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <p className="text-lg">{customer.phone_number2 || 'N/A'}</p>
                        </div>
                    </div>
                    <div className="md:col-span-2">
                        <p className="text-sm font-medium text-muted-foreground">Address</p>
                        <div className="flex items-start gap-2">
                            <MapPin className="h-4 w-4 text-muted-foreground mt-1" />
                            <p className="text-lg">{fullAddress()}</p>
                        </div>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-muted-foreground">Account Status</p>
                        <Badge variant={customer.is_active ? 'default' : 'secondary'}>
                            {customer.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                    </div>
                    {customer.created_by_email && (
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Created By</p>
                            <div className="flex items-center gap-2">
                                <Mail className="h-4 w-4 text-muted-foreground" />
                                <p className="text-lg">{customer.created_by_email}</p>
                            </div>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};

const LedgerSummaryComponent = ({ summary }: { summary: LedgerSummary }) => {
  const outstandingBalance = summary.current_balance;
  const isCredit = outstandingBalance < 0;
  
  return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Opening Balance</CardTitle>
                    <Coins className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(summary.opening_balance)}</div>
                    <p className="text-xs text-muted-foreground">
                        As of {summary.start_date ? format(parseISO(summary.start_date), 'MMM dd, yyyy') : 'N/A'}
                    </p>
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Current Balance</CardTitle>
                    <Coins className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className={`text-2xl font-bold ${isCredit ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(Math.abs(outstandingBalance))}
                    </div>
                    <div className="flex items-center gap-1 text-xs">
                        {isCredit ? (
                            <>
                                <TrendingDown className="h-3 w-3 text-green-600" />
                                <span className="text-green-600">Credit Balance</span>
                            </>
                        ) : (
                            <>
                                <TrendingUp className="h-3 w-3 text-red-600" />
                                <span className="text-red-600">Debit Balance</span>
                            </>
                        )}
                    </div>
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Invoiced</CardTitle>
                    <Coins className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(summary.total_invoiced)}</div>
                    <p className="text-xs text-muted-foreground">
                        {summary.total_invoices} invoices
                    </p>
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Payments</CardTitle>
                    <Coins className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-green-600">{formatCurrency(summary.total_payments)}</div>
                    <p className="text-xs text-muted-foreground">
                        {summary.total_payment_transactions} payments
                    </p>
                </CardContent>
            </Card>
        </div>
    );
};

const TransactionsTable = ({ transactions }: { transactions: CustomerLedgerTransaction[] }) => {
  const getTransactionTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'invoice': return 'bg-blue-100 text-blue-800';
      case 'payment': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle>Transaction Details</CardTitle>
                        <CardDescription>All transactions for the selected customer</CardDescription>
                    </div>
                    {/* Export button with permission check */}
                    <Can perform="export_customerledger">
                        <Button variant="outline" size="sm">
                            <Download className="h-4 w-4 mr-2" />
                            Export
                        </Button>
                    </Can>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Document #</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead className="text-right">Debit</TableHead>
                            <TableHead className="text-right">Credit</TableHead>
                            <TableHead className="text-right">Balance</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {transactions.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                    No transactions found for this customer.
                                </TableCell>
                            </TableRow>
                        ) : (
                            transactions.map((transaction, index) => (
                                <TableRow key={`${transaction.transaction_id}-${index}`}>
                                    <TableCell className="whitespace-nowrap">
                                        {formatDate(transaction.transaction_date)}
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={getTransactionTypeColor(transaction.transaction_type)}>
                                            {transaction.transaction_type}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="font-mono">
                                        {transaction.document_number || 'N/A'}
                                    </TableCell>
                                    <TableCell className="max-w-[200px] truncate">
                                        {transaction.description}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {transaction.debit_amount > 0 ? formatCurrency(transaction.debit_amount) : '-'}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {transaction.credit_amount > 0 ? formatCurrency(transaction.credit_amount) : '-'}
                                    </TableCell>
                                    <TableCell className={`text-right font-semibold ${
                                        transaction.running_balance < 0 ? 'text-green-600' : 'text-red-600'
                                    }`}>
                                        {formatCurrency(Math.abs(transaction.running_balance))}
                                        {transaction.running_balance < 0 ? ' CR' : ' DR'}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
};

const BalanceTrend = ({ transactions }: { transactions: CustomerLedgerTransaction[] }) => {
  const significantChanges = transactions
    .filter(t => Math.abs(t.running_balance) > 100)
    .slice(0, 5);

  if (significantChanges.length === 0) return null;

  return (
        <Card>
            <CardHeader>
                <CardTitle>Recent Balance Changes</CardTitle>
                <CardDescription>Significant balance movements</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-3">
                    {significantChanges.map((transaction, index) => (
                        <div key={`trend-${index}`} className="flex items-center justify-between border-b pb-2 last:border-0">
                            <div>
                                <p className="font-medium">{formatDate(transaction.transaction_date)}</p>
                                <p className="text-sm text-muted-foreground">{transaction.transaction_type}</p>
                            </div>
                            <div className={`text-right font-semibold ${
                                transaction.running_balance < 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                                {formatCurrency(Math.abs(transaction.running_balance))}
                                {transaction.running_balance < 0 ? ' CR' : ' DR'}
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
};


export default function CustomerLedgerPage() {
  // Add auth hook
  const { can, loading: authLoading } = useAuth();
  
  // Permission checks
  const canViewReport = can('view_customerledger');
  const canExportReport = can('export_customerledger');
  
  // State for report data
  const [ledgerReport, setLedgerReport] = useState<CustomerLedgerReport | null>(null);
  const [detailedCustomerInfo, setDetailedCustomerInfo] = useState<Customer | null>(null);
  const [transformedData, setTransformedData] = useState<{
    summary: LedgerSummary;
    transactions: CustomerLedgerTransaction[];
    customerInfo: CustomerLedgerInfo;
  } | null>(null);
  
  // State for UI
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Filter states
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [selectedCustomerData, setSelectedCustomerData] = useState<Customer | null>(null);
  
  // Search states
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [customerSearchResults, setCustomerSearchResults] = useState<Customer[]>([]);
  const [isCustomerSearching, setIsCustomerSearching] = useState(false);

  // Handle auth loading state
  if (authLoading) {
    return (
      <div className="container mx-auto py-6 space-y-6">
        <div className="text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="mt-2 text-foreground/80">Loading...</p>
        </div>
      </div>
    );
  }

  // Handle access denied
  if (!canViewReport) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h1 className="text-xl font-bold">Access Denied</h1>
        <p className="text-muted-foreground">You do not have permission to view Customer Ledger reports.</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link href="/Accounts/reports">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Reports
          </Link>
        </Button>
      </div>
    );
  }

  // 1. Customer Search Logic with Debounce
  useEffect(() => {
    const fetchCustomers = async () => {
      if (customerSearchTerm.trim().length < 2) {
        setCustomerSearchResults([]);
        return;
      }
      setIsCustomerSearching(true);
      try {
        const response = await getCustomers({ search: customerSearchTerm, page_size: 10 });
        setCustomerSearchResults(response.results);
      } catch (err) {
        console.error("Failed to search customers:", err);
        toast.error("Could not fetch customer search results.");
      } finally {
        setIsCustomerSearching(false);
      }
    };

    const debounceTimer = setTimeout(() => {
      fetchCustomers();
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [customerSearchTerm]);

  // 2. Fetch detailed customer information
  const fetchCustomerDetails = useCallback(async (customerId: number) => {
    try {
      const customerDetails = await getCustomerById(customerId);
      return customerDetails;
    } catch (err) {
      console.error('Failed to fetch customer details:', err);
      return null;
    }
  }, []);

  // 3. Main function to generate ledger report
  const handleGenerateReport = useCallback(async () => {
    if (selectedCustomerId === null) {
      setError('Please select a customer');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setLedgerReport(null);
    setDetailedCustomerInfo(null);
    setTransformedData(null);

    try {
      const customerId = selectedCustomerId;
      
      const [ledgerResult, customerDetails] = await Promise.allSettled([
        getCustomerLedger(customerId),
        fetchCustomerDetails(customerId)
      ]);

      if (ledgerResult.status === 'rejected') {
        throw ledgerResult.reason;
      }

      if ('error' in ledgerResult.value) {
        const details = (ledgerResult.value as ApiError).details;
        throw new Error(`Customer Ledger Error: ${ledgerResult.value.error}${details ? ` (${details})` : ''}`);
      }

      const apiData = ledgerResult.value as CustomerLedgerReport;
      setLedgerReport(apiData);
      
      const customerInfo = customerDetails.status === 'fulfilled' ? customerDetails.value : null;
      setDetailedCustomerInfo(customerInfo);
      
      const transformed = transformLedgerDetails(apiData, customerInfo || undefined);
      setTransformedData(transformed);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(`Failed to generate ledger report: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  }, [selectedCustomerId, fetchCustomerDetails]);

  // 4. Auto-generate report when customer ID is selected
  useEffect(() => {
    if (selectedCustomerId !== null) {
      handleGenerateReport();
    }
  }, [selectedCustomerId, handleGenerateReport]);

  // 5. Handle Customer Selection
  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomerId(customer.id);
    setSelectedCustomerData(customer);
    setCustomerSearchTerm(customer.customer_name); 
    setCustomerSearchResults([]);
  };
  
  // 6. Handle Clearing Customer Selection
  const handleClearSelection = () => {
    setSelectedCustomerId(null);
    setSelectedCustomerData(null);
    setCustomerSearchTerm('');
    setCustomerSearchResults([]);
    setTransformedData(null);
  };

  // 7. Handle Export (if needed)
  const handleExport = () => {
    if (canExportReport && transformedData) {
      toast.success('Exporting customer ledger...');
      // Add your export logic here
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Go Back Button */}
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" asChild className="mb-4">
          <Link href="/Accounts/reports">
            <span className="flex items-center">
              <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
            </span>
          </Link>
        </Button>
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Customer Ledger Report</h1>
        <p className="text-muted-foreground">
          View detailed transaction history and current balance for customers.
        </p>
      </div>

      {/* Filter Controls */}
      <Card>
        <CardHeader>
          <CardTitle>Select Customer</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[300px]">
            <label className="text-sm font-medium block mb-2">Customer</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search by name or phone..." 
                value={customerSearchTerm} 
                onChange={(e) => {
                  setCustomerSearchTerm(e.target.value);
                  if (selectedCustomerId) {
                    handleClearSelection();
                  }
                }}
                autoComplete="off" 
                className="pl-10 pr-12" 
                readOnly={!!selectedCustomerId}
              />
              
              {selectedCustomerData && selectedCustomerId !== null && (
                 <Badge 
                    variant="secondary" 
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 cursor-pointer transition-all"
                    onClick={handleClearSelection}
                  >
                    {selectedCustomerData.customer_name} <X className="ml-1 h-3 w-3" />
                  </Badge>
              )}
              
              {customerSearchTerm && !selectedCustomerId && (
                <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto top-full mt-1">
                  {isCustomerSearching ? (
                    <div className="p-4 flex items-center justify-center text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" /> 
                      Searching...
                    </div>
                  ) : customerSearchResults.length > 0 ? (
                    customerSearchResults.map((c) => (
                      <div 
                        key={c.id} 
                        className="p-3 hover:bg-muted cursor-pointer border-b last:border-b-0" 
                        onClick={() => handleCustomerSelect(c)}
                      >
                        <p className="font-medium">{c.customer_name}</p>
                        <p className="text-sm text-muted-foreground">Phone: {c.phone_number1}</p>
                      </div>
                    ))
                  ) : (
                    <p className="p-4 text-muted-foreground text-center">No customers found.</p>
                  )}
                </div>
              )}
            </div>
          </div>
          
          <div>
            <Button 
              onClick={handleGenerateReport} 
              disabled={isLoading || !selectedCustomerId} 
              className="min-w-[120px]"
            >
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Search className="mr-2 h-4 w-4" />
              )}
              {isLoading ? 'Loading...' : 'Generate'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Display Area */}
      {isLoading && (
        <div className="text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
          <p className="mt-2 text-muted-foreground">Loading customer ledger...</p>
        </div>
      )}
      
      {error && !isLoading && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {!isLoading && !error && transformedData && (
        <div className="space-y-6">
          <Tabs defaultValue="summary">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="summary">Summary</TabsTrigger>
              <TabsTrigger value="transactions">Transactions</TabsTrigger>
              <TabsTrigger value="details">Customer Details</TabsTrigger>
            </TabsList>
            
            <TabsContent value="summary" className="space-y-6">
              <CustomerInfo customer={transformedData.customerInfo} />
              <LedgerSummaryComponent summary={transformedData.summary} />
              <BalanceTrend transactions={transformedData.transactions} />
            </TabsContent>
            
            <TabsContent value="transactions">
              <TransactionsTable transactions={transformedData.transactions} />
            </TabsContent>
            
            <TabsContent value="details">
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Customer Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Member Since</p>
                      <p className="text-lg font-semibold">
                        {transformedData.customerInfo.customer_created_at 
                          ? format(parseISO(transformedData.customerInfo.customer_created_at), 'MMM dd, yyyy')
                          : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Purchased</p>
                      <p className="text-lg font-semibold">
                        {formatCurrency(parseFloat(transformedData.customerInfo.total_purchased) || 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Paid</p>
                      <p className="text-lg font-semibold text-green-600">
                        {formatCurrency(parseFloat(transformedData.customerInfo.total_paid) || 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Due</p>
                      <p className={`text-lg font-semibold ${
                        parseFloat(transformedData.customerInfo.total_due) > 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {formatCurrency(parseFloat(transformedData.customerInfo.total_due) || 0)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle>Ledger Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Current Balance</p>
                      <p className={`text-lg font-semibold ${
                        transformedData.summary.current_balance < 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {formatCurrency(Math.abs(transformedData.summary.current_balance))}
                        {transformedData.summary.current_balance < 0 ? ' CR' : ' DR'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Transactions</p>
                      <p className="text-lg font-semibold">
                        {transformedData.transactions.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Invoices</p>
                      <p className="text-lg font-semibold">
                        {transformedData.summary.total_invoices}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Payments</p>
                      <p className="text-lg font-semibold">
                        {transformedData.summary.total_payment_transactions}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      )}
      
      {!isLoading && !error && !transformedData && selectedCustomerId === null && (
        <div className="text-center py-12 text-muted-foreground">
          <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Select a customer to view their ledger report.</p>
        </div>
      )}
    </div>
  );
}