// app/(protected)/Reports/supplier-ledger/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Loader2, User, Calendar, Coins, AlertCircle, ArrowLeft, TrendingUp, TrendingDown, Search, Phone, MapPin, Mail, X, Warehouse } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatCurrency, formatDate } from '@/lib/utils/utils';
import { getSupplierLedger } from "@/app/(protected)/Accounts/reports/actions/actions";
import { ApiError, LedgerDetailEntry } from '@/app/(protected)/Accounts/reports/types/Types';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { getAllSuppliers, getSupplier as fetchSupplierById } from '../../../Inventory/supplier/actions/Supplieractions'; 

// Fix the Supplier interface to match API response
export interface Supplier {
    id: number;
    supplier_name: string;
    supplier_address: string;
    supplier_telephone_number: string;
    is_active: boolean;
    created_by: number;
    created_by_email: string;
    supplier_balance: string;
    total_purchased: string;
    total_paid: string;
    total_due: string;
    supplier_created_at: string;
    supplier_updated_at: string;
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

export interface SupplierLedgerTransaction {
  transaction_id: number;
  transaction_date: string;
  transaction_type: string;
  document_number: string | null;
  description: string;
  debit_amount: number;
  credit_amount: number;
  running_balance: number;
  invoice_number: string | null;
  po_number?: string | null;
}

export interface SupplierLedgerReport {
  supplier_id: number;
  supplier_name: string;
  maintained_total_purchased: string; 
  maintained_total_paid: string; 
  maintained_total_due: string; 
  calculated_final_balance_from_ledger: string;
  we_owe_supplier: string; 
  supplier_owes_us: string; 
  total_transactions_in_ledger: number;
  generated_at: string;
  ledger_details: LedgerDetailEntry[];
}

export interface SupplierLedgerInfo {
  id: number;
  name: string;
  supplier_telephone_number: string;
  address: string;
  supplier_balance: string;
  total_purchased_from_supplier: string;
  total_paid_to_supplier: string;
  total_due: string;
  supplier_created_at: string;
  is_active: boolean;
  created_by_email: string | null;
}

// Helper type for API responses that might have different shapes
interface ApiSupplier {
  id: number;
  supplier_name: string;
  supplier_address: string;
  supplier_telephone_number: string;
  is_active: boolean;
  created_by: number;
  created_by_email: string;
  supplier_balance: string;
  total_purchased: string;
  total_paid: string;
  total_due: string;
  supplier_created_at: string;
  supplier_updated_at: string;
}

// Helper function to convert API supplier to our Supplier type
function normalizeSupplier(apiSupplier: any): Supplier {
  return {
    id: apiSupplier.id,
    supplier_name: apiSupplier.supplier_name,
    supplier_address: apiSupplier.supplier_address,
    supplier_telephone_number: apiSupplier.supplier_telephone_number,
    is_active: apiSupplier.is_active,
    created_by: apiSupplier.created_by || 0, // Provide default if null
    created_by_email: apiSupplier.created_by_email || '',
    supplier_balance: apiSupplier.supplier_balance || '0.00',
    total_purchased: apiSupplier.total_purchased || '0.00',
    total_paid: apiSupplier.total_paid || '0.00',
    total_due: apiSupplier.total_due || '0.00',
    supplier_created_at: apiSupplier.supplier_created_at,
    supplier_updated_at: apiSupplier.supplier_updated_at || apiSupplier.supplier_created_at,
  };
}

function transformSupplierLedgerDetails(apiData: SupplierLedgerReport, detailedSupplierInfo?: Supplier): {
  summary: LedgerSummary;
  transactions: SupplierLedgerTransaction[];
  supplierInfo: SupplierLedgerInfo;
} {
  const transactions: SupplierLedgerTransaction[] = apiData.ledger_details.map((entry) => ({
    transaction_id: entry.reference_id,
    transaction_date: entry.timestamp,
    transaction_type: entry.transaction_type === 'purchased' ? 'Bill/Purchase' : 
                     entry.transaction_type === 'payment' ? 'Payment Out' : entry.transaction_type,
    document_number: entry.po_number || entry.invoice_number || `TX-${entry.reference_id}`,
    description: entry.description,
    debit_amount: parseFloat(entry.debit) || 0,
    credit_amount: parseFloat(entry.credit) || 0,
    running_balance: parseFloat(entry.running_balance) || 0,
    invoice_number: entry.invoice_number,
    po_number: entry.po_number
  }));

  const totalInvoices = apiData.ledger_details.filter(t => t.transaction_type === 'purchased').length;
  const totalPayments = apiData.ledger_details.filter(t => t.transaction_type === 'payment').length;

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
    total_invoiced: parseFloat(apiData.maintained_total_purchased) || 0, 
    total_payments: parseFloat(apiData.maintained_total_paid) || 0, 
    total_invoices: totalInvoices,
    total_payment_transactions: totalPayments,
  };

  const supplierInfo: SupplierLedgerInfo = detailedSupplierInfo ? {
    id: detailedSupplierInfo.id,
    name: detailedSupplierInfo.supplier_name,
    supplier_telephone_number: detailedSupplierInfo.supplier_telephone_number,
    address: detailedSupplierInfo.supplier_address,
    supplier_balance: detailedSupplierInfo.supplier_balance,
    total_purchased_from_supplier: detailedSupplierInfo.total_purchased,
    total_paid_to_supplier: detailedSupplierInfo.total_paid,
    total_due: detailedSupplierInfo.total_due,
    supplier_created_at: detailedSupplierInfo.supplier_created_at,
    is_active: detailedSupplierInfo.is_active,
    created_by_email: detailedSupplierInfo.created_by_email,
  } : {
    id: apiData.supplier_id,
    name: apiData.supplier_name,
    supplier_telephone_number: '',
    address: '',
    supplier_balance: apiData.calculated_final_balance_from_ledger,
    total_purchased_from_supplier: apiData.maintained_total_purchased,
    total_paid_to_supplier: apiData.maintained_total_paid,
    total_due: apiData.maintained_total_due,
    supplier_created_at: '',
    is_active: true,
    created_by_email: null,
  };

  return { summary, transactions, supplierInfo };
}

const SupplierInfo = ({ supplier }: { supplier: SupplierLedgerInfo }) => {
  const fullAddress = () => {
    const parts = [];
    if (supplier.address) parts.push(supplier.address);
    return parts.length > 0 ? parts.join(', ') : 'N/A';
  };

  return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Warehouse className="h-5 w-5" />
                    Supplier Information
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <p className="text-sm font-medium text-muted-foreground">Supplier Name</p>
                        <p className="text-lg font-semibold">{supplier.name}</p>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-muted-foreground">Supplier ID</p>
                        <p className="text-lg font-semibold">{supplier.id}</p>
                    </div>
                     <div>
                        <p className="text-sm font-medium text-muted-foreground">Contact Phone</p>
                        <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <p className="text-lg">{supplier.supplier_telephone_number || 'N/A'}</p>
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
                        <Badge variant={supplier.is_active ? 'default' : 'secondary'}>
                            {supplier.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

const LedgerSummaryComponent = ({ summary }: { summary: LedgerSummary }) => {
  const outstandingBalance = summary.current_balance;
  const weOweSupplier = outstandingBalance < 0;
  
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
                    <div className={`text-2xl font-bold ${weOweSupplier ? 'text-red-600' : 'text-green-600'}`}>
                        {formatCurrency(Math.abs(outstandingBalance))}
                    </div>
                    <div className="flex items-center gap-1 text-xs">
                        {weOweSupplier ? (
                            <>
                                <TrendingUp className="h-3 w-3 text-red-600" />
                                <span className="text-red-600">We Owe Supplier (Liability)</span>
                            </>
                        ) : (
                            <>
                                <TrendingDown className="h-3 w-3 text-green-600" />
                                <span className="text-green-600">Supplier Owes Us (Asset)</span>
                            </>
                        )}
                    </div>
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Purchased (Bills)</CardTitle>
                    <Coins className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(summary.total_invoiced)}</div>
                    <p className="text-xs text-muted-foreground">
                        {summary.total_invoices} bills
                    </p>
                </CardContent>
            </Card>
            
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Payments Out</CardTitle>
                    <Coins className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-blue-600">{formatCurrency(summary.total_payments)}</div>
                    <p className="text-xs text-muted-foreground">
                        {summary.total_payment_transactions} payments
                    </p>
                </CardContent>
            </Card>
        </div>
    );
};

const TransactionsTable = ({ transactions }: { transactions: SupplierLedgerTransaction[] }) => {
  const getTransactionTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'bill/purchase': return 'bg-orange-100 text-orange-800';
      case 'payment out': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };
  
  return (
        <Card>
            <CardHeader>
                <CardTitle>Supplier Transaction Details</CardTitle>
                <CardDescription>All transactions for the selected supplier</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>PO # / Document</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead className="text-right">Debit (Payment Out)</TableHead>
                            <TableHead className="text-right">Credit (Bill/Purchase)</TableHead>
                            <TableHead className="text-right">Balance</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {transactions.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                    No transactions found for this supplier.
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
                                        {transaction.po_number || transaction.document_number || 'N/A'}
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
                                        transaction.running_balance < 0 ? 'text-red-600' : 'text-green-600'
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

const BalanceTrend = ({ transactions }: { transactions: SupplierLedgerTransaction[] }) => {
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
                                  transaction.running_balance < 0 ? 'text-red-600' : 'text-green-600'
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

// --------------------------------------------------
// Main Component
// --------------------------------------------------

export default function SupplierLedgerPage() {
  const [ledgerReport, setLedgerReport] = useState<SupplierLedgerReport | null>(null);
  const [detailedSupplierInfo, setDetailedSupplierInfo] = useState<Supplier | null>(null);
  const [transformedData, setTransformedData] = useState<{
    summary: LedgerSummary;
    transactions: SupplierLedgerTransaction[];
    supplierInfo: SupplierLedgerInfo;
  } | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(null);
  const [selectedSupplierData, setSelectedSupplierData] = useState<Supplier | null>(null);
  
  const [supplierSearchTerm, setSupplierSearchTerm] = useState('');
  const [supplierSearchResults, setSupplierSearchResults] = useState<Supplier[]>([]);
  const [isSupplierSearching, setIsSupplierSearching] = useState(false);

  // 1. Supplier Search Logic with Debounce
  useEffect(() => {
    const fetchSuppliers = async () => {
      if (supplierSearchTerm.trim().length < 2) {
        setSupplierSearchResults([]);
        return;
      }
      setIsSupplierSearching(true);
      try {
        // Create URLSearchParams correctly
        const params = new URLSearchParams();
        params.append('search', supplierSearchTerm);
        params.append('limit', '10');
        
        const response = await getAllSuppliers(params);
        
        // Normalize the response to our Supplier type
        if (response && typeof response === 'object') {
          if ('results' in response) {
            const normalizedResults = (response.results as any[]).map(normalizeSupplier);
            setSupplierSearchResults(normalizedResults);
          } else if (Array.isArray(response)) {
            const normalizedResults = response.map(normalizeSupplier);
            setSupplierSearchResults(normalizedResults);
          } else {
            setSupplierSearchResults([]);
          }
        } else {
          setSupplierSearchResults([]);
        }
        
      } catch (err) {
        console.error("Failed to search suppliers:", err);
        toast.error("Could not fetch supplier search results.");
        setSupplierSearchResults([]);
      } finally {
        setIsSupplierSearching(false);
      }
    };

    const debounceTimer = setTimeout(() => {
      fetchSuppliers();
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [supplierSearchTerm]);

  const fetchSupplierDetails = useCallback(async (supplierId: number) => {
    try {
      const supplierDetails = await fetchSupplierById(supplierId); 
      // Normalize the supplier details
      return supplierDetails ? normalizeSupplier(supplierDetails) : null;
    } catch (err) {
      console.error('Failed to fetch supplier details:', err);
      return null;
    }
  }, []);

  const handleGenerateReport = useCallback(async () => {
    if (selectedSupplierId === null) {
      setError('Please select a supplier');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setLedgerReport(null);
    setDetailedSupplierInfo(null);
    setTransformedData(null);

    try {
      const supplierId = selectedSupplierId;
      
      const [ledgerResult, supplierDetails] = await Promise.allSettled([
        getSupplierLedger(supplierId),
        fetchSupplierDetails(supplierId)
      ]);

      if (ledgerResult.status === 'rejected') {
        throw ledgerResult.reason;
      }

      const apiData = ledgerResult.value;
      if ('error' in apiData) {
        const details = (apiData as ApiError).details;
        throw new Error(`Supplier Ledger Error: ${apiData.error}${details ? ` (${details})` : ''}`);
      }

      setLedgerReport(apiData as SupplierLedgerReport);
      
      const supplierInfo = supplierDetails.status === 'fulfilled' ? supplierDetails.value : null;
      setDetailedSupplierInfo(supplierInfo);
      
      const transformed = transformSupplierLedgerDetails(apiData as SupplierLedgerReport, supplierInfo || undefined);
      setTransformedData(transformed);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : (typeof err === 'string' ? err : 'An unknown error occurred');
      setError(`Failed to generate ledger report: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  }, [selectedSupplierId, fetchSupplierDetails]);

  useEffect(() => {
    if (selectedSupplierId !== null) {
      handleGenerateReport();
    }
  }, [selectedSupplierId]);

  const handleSupplierSelect = (supplier: Supplier) => {
    setSelectedSupplierId(supplier.id);
    setSelectedSupplierData(supplier);
    setSupplierSearchTerm(supplier.supplier_name); 
    setSupplierSearchResults([]);
  };

  const handleClearSelection = () => {
    setSelectedSupplierId(null);
    setSelectedSupplierData(null);
    setSupplierSearchTerm('');
    setSupplierSearchResults([]);
    setError(null);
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
        <h1 className="text-2xl font-bold">Supplier Ledger Report</h1>
        <p className="text-muted-foreground">
          View detailed transaction history and current balance for suppliers.
        </p>
      </div>

      {/* Filter Controls */}
      <Card>
        <CardHeader>
          <CardTitle>Select Supplier</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[300px]">
            <label className="text-sm font-medium block mb-2">Supplier</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search by name or phone..." 
                value={selectedSupplierData ? selectedSupplierData.supplier_name : supplierSearchTerm} 
                onChange={(e) => {
                  setSupplierSearchTerm(e.target.value);
                  if (selectedSupplierId) {
                    setSelectedSupplierId(null);
                    setSelectedSupplierData(null);
                  }
                }}
                autoComplete="off" 
                className="pl-10 pr-12" 
                readOnly={!!selectedSupplierId && selectedSupplierData?.supplier_name === supplierSearchTerm}
              />
              
              {selectedSupplierData && selectedSupplierId !== null && (
                 <Badge 
                    variant="secondary" 
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 cursor-pointer transition-all"
                    onClick={handleClearSelection}
                  >
                    {selectedSupplierData.supplier_name} <X className="ml-1 h-3 w-3" />
                  </Badge>
              )}
              
              {supplierSearchTerm && !selectedSupplierId && (
                <div className="absolute z-20 w-full bg-card border rounded-md shadow-lg max-h-60 overflow-auto top-full mt-1">
                  {isSupplierSearching ? (
                    <div className="p-4 flex items-center justify-center text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" /> 
                      Searching...
                    </div>
                  ) : supplierSearchResults.length > 0 ? (
                    supplierSearchResults.map((s) => (
                      <div 
                        key={s.id} 
                        className="p-3 hover:bg-muted cursor-pointer border-b last:border-b-0" 
                        onClick={() => handleSupplierSelect(s)}
                      >
                        <p className="font-medium">{s.supplier_name}</p>
                        <p className="text-sm text-muted-foreground">Phone: {s.supplier_telephone_number}</p>
                      </div>
                    ))
                  ) : (
                    <p className="p-4 text-muted-foreground text-center">No suppliers found matching "{supplierSearchTerm}"</p>
                  )}
                </div>
              )}
            </div>
          </div>
          
          <div>
            <Button 
              onClick={handleGenerateReport} 
              disabled={isLoading || !selectedSupplierId} 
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
          <p className="mt-2 text-muted-foreground">Loading supplier ledger...</p>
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
              <TabsTrigger value="details">Supplier Details</TabsTrigger>
            </TabsList>
            
            <TabsContent value="summary" className="space-y-6">
              <SupplierInfo supplier={transformedData.supplierInfo} />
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
                    <CardTitle>Supplier Account Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Member Since</p>
                      <p className="text-lg font-semibold">
                        {transformedData.supplierInfo.supplier_created_at 
                          ? format(parseISO(transformedData.supplierInfo.supplier_created_at), 'MMM dd, yyyy')
                          : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Purchases (Bills)</p>
                      <p className="text-lg font-semibold">
                        {formatCurrency(parseFloat(transformedData.supplierInfo.total_purchased_from_supplier) || 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Paid</p>
                      <p className="text-lg font-semibold text-blue-600">
                        {formatCurrency(parseFloat(transformedData.supplierInfo.total_paid_to_supplier) || 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Net Due (Liability)</p>
                      <p className={`text-lg font-semibold ${
                        parseFloat(transformedData.supplierInfo.total_due) > 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {formatCurrency(Math.abs(parseFloat(transformedData.supplierInfo.total_due) || 0))}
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
                        transformedData.summary.current_balance < 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {formatCurrency(Math.abs(transformedData.summary.current_balance))}
                        {transformedData.summary.current_balance < 0 ? ' CR (We Owe)' : ' DR (Owes Us)'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Transactions</p>
                      <p className="text-lg font-semibold">
                        {transformedData.transactions.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Bills/Purchases</p>
                      <p className="text-lg font-semibold">
                        {transformedData.summary.total_invoices}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Payments Out</p>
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
      
      {!isLoading && !error && !transformedData && selectedSupplierId === null && (
        <div className="text-center py-12 text-muted-foreground">
          <Warehouse className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Select a supplier to view their ledger report.</p>
        </div>
      )}
    </div>
  );
}