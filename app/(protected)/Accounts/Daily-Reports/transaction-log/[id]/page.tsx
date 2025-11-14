'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, ArrowLeft, FileText } from 'lucide-react';
import { getTransactionById } from '../actions/transaction-logActions';
import { formatCurrency, formatDateTime } from '@/lib/utils/utils';


interface Branch {
  id: number;
  name: string;
  phone_number?: string;
  address?: string;
}

interface User {
  id: number;
  email: string;
  full_name?: string;
  emp_id?: string;
}

interface PaymentType {
  id: number;
  name: string;
}

interface SourceObject {
  id: number;
  amount: string;
  payment_type: number;
  payment_date: string;
  invoice: number;
}

interface BankDetails {
  id: number;
  name: string;
}

interface BankAccount {
  id: number;
  bank_details: BankDetails;
  account_name: string;
  account_number: string;
  balance: string;
  is_default_clearing_account: boolean;
  bank: number;
}

interface CashAccount {
  id: number;
  balance: string;
  branch_details: { id: number; name: string };
  branch_name: string;
}

interface PettyCashAccount {
  id: number;
  branch_name: string;
  balance: string;
}

interface Transaction {
  id: number;
  date: string;
  amount: string;
  transaction_type: string;
  notes: string | null;
  has_balance_updated?: boolean;
  content_type_model?: string | null;
  source_object_id?: number | null;
  source_object_display?: SourceObject | null;
  cheque_number?: string | null;
  cheque_status?: string | null;
  branch: Branch;
  user: User | null;
  payment_type: PaymentType;
  supplier_details?: any | null;
  bank_account?: BankAccount | null;
  mfs_account?: any | null;
  cash_account?: CashAccount | null;
  petty_cash_account?: PettyCashAccount | null;
  supplier?: any | null;
}

interface PageProps {
  params: {
    id: string;
  };
}

export default function TransactionDetailPage({ params }: PageProps) {
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resolvedParams, setResolvedParams] = useState<{ id: string } | null>(null);
  const router = useRouter();

  useEffect(() => {
    const resolveParams = async () => {
      const resolved = await params;
      setResolvedParams(resolved);
    };

    resolveParams();
  }, [params]);

  useEffect(() => {
    const fetchTransaction = async () => {
      if (!resolvedParams?.id) return;

      try {
        setIsLoading(true);
        setError(null);
        console.log('Fetching transaction with ID:', resolvedParams.id);
        const data = await getTransactionById(resolvedParams.id);
        console.log('API Response:', data);
        setTransaction(data as Transaction);
      } catch (err) {
        console.error('Error fetching transaction:', err);
        setError(err instanceof Error ? err.message : 'Failed to load transaction details');
      } finally {
        setIsLoading(false);
      }
    };

    fetchTransaction();
  }, [resolvedParams?.id]);

  const handleBack = () => {
    router.back();
  };

  const handleViewInvoice = () => {
    if (transaction?.source_object_display?.invoice) {
      window.open(`/Sale/invoice/${transaction.source_object_display.invoice}`, '_blank');
    }
  };
  const getBranchName = () => transaction?.branch?.name || 'N/A';
  const getUserName = () => transaction?.user?.full_name || transaction?.user?.email || 'Unknown';
  const getUserEmpId = () => transaction?.user?.emp_id || 'N/A';
  const getUserEmail = () => transaction?.user?.email || 'N/A';
  const getNotes = () => transaction?.notes || 'No notes available';
  const getStatus = () => transaction?.has_balance_updated ?? false;

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mr-3" />
          <span>Loading transaction details...</span>
        </div>
      </div>
    );
  }

  if (error || !transaction) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="py-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-destructive mb-4">Transaction Not Found</h2>
              <p className="text-muted-foreground mb-6">
                {error || 'The requested transaction could not be found.'}
              </p>
              <Button onClick={handleBack}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Transactions
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
            <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <Button variant="outline" size="icon" onClick={handleBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold ">Transaction Details</h1>
            <p className="text-gray-600 mt-1">Transaction ID: {transaction.id}</p>
          </div>
        </div>
        
        <div className="flex space-x-2">
          <Button 
            onClick={handleViewInvoice} 
            disabled={!transaction.source_object_display?.invoice}
          >
            <FileText className="h-4 w-4 mr-2" />
            View Invoice
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
           <Card>
            <CardHeader>
              <CardTitle>Transaction Information</CardTitle>
              <CardDescription>Details about this transaction</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Amount</label>
                    <p className="text-3xl font-bold mt-1">
                      {formatCurrency(transaction.amount)}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Transaction Type</label>
                    <div className="flex items-center mt-1">
                      <Badge 
                        variant="outline" 
                        className="text-lg font-semibold capitalize"
                      >
                        {transaction.transaction_type.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Date & Time</label>
                    <p className=" mt-1">{formatDateTime(transaction.date)}</p>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Payment Method</label>
                    <p className="text-lg font-semibold  mt-1">
                      {transaction.payment_type.name}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Status</label>
                    <div className="mt-1">
                      <Badge
                        className={
                          getStatus()
                            ? 'bg-green-100 text-green-800 hover:bg-green-100'
                            : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100'
                        }
                      >
                        {getStatus() ? 'Completed' : 'Pending'}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Notes</label>
                    <p className=" mt-1 bg-muted/50 p-3 rounded-md">
                      {getNotes()}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {transaction.source_object_display && (
            <Card>
              <CardHeader>
                <CardTitle>Invoice Details</CardTitle>
                <CardDescription>Related invoice information</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-sm font-medium">Invoice ID</label>
                    <p className=" mt-1 font-medium">
                      #{transaction.source_object_display.invoice}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Payment Date</label>
                    <p className=" mt-1">
                      {formatDateTime(transaction.source_object_display.payment_date)}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Invoice Amount</label>
                    <p className=" mt-1 font-medium">
                      {formatCurrency(transaction.source_object_display.amount)}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Payment Type ID</label>
                    <p className=" mt-1">
                      {transaction.source_object_display.payment_type}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Branch Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Branch Name</label>
                  <p className=" mt-1 font-medium">{getBranchName()}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Address</label>
                  <p className=" mt-1">{transaction.branch.address || 'N/A'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Phone</label>
                  <p className=" mt-1">{transaction.branch.phone_number || 'N/A'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Processed By</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Employee Name</label>
                  <p className=" mt-1 font-medium">{getUserName()}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Employee ID</label>
                  <p className=" mt-1">{getUserEmpId()}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Email</label>
                  <p className=" mt-1 break-all">{getUserEmail()}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Account Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium mb-1">Payment Account</p>
                  <div className="p-3 rounded-md bg-muted/50 text-sm">
                    {transaction.bank_account && (
                      <div>
                        <p className="font-semibold">{transaction.bank_account.account_name}</p>
                        <p className="text-muted-foreground">
                          {transaction.bank_account.bank_details.name} - {transaction.bank_account.account_number}
                        </p>
                      </div>
                    )}
                    {transaction.mfs_account && (
                      <div>
                        <p className="font-semibold">{transaction.mfs_account.provider_name}</p>
                        <p className="text-muted-foreground">{transaction.mfs_account.account_number}</p>
                      </div>
                    )}
                    {transaction.cash_account && (
                      <div>
                        <p className="font-semibold">Main Cash Drawer</p>
                        <p className="text-muted-foreground">{transaction.cash_account.branch_name}</p>
                      </div>
                    )}
                    {transaction.petty_cash_account && (
                      <div>
                        <p className="font-semibold">Petty Cash</p>
                        <p className="text-muted-foreground">{transaction.petty_cash_account.branch_name}</p>
                      </div>
                    )}
                    {!transaction.bank_account && !transaction.mfs_account && !transaction.cash_account && !transaction.petty_cash_account && (
                      <p className="text-muted-foreground">N/A</p>
                    )}
                  </div>
                </div>

                {transaction.payment_type.name === 'Cheque' && (
                  <div>
                    <p className="text-sm font-medium mb-1">Cheque Details</p>
                    <div className="p-3 rounded-md bg-muted/50 text-sm space-y-2">
                      <div className="flex justify-between">
                        <span>Cheque Number</span>
                        <span className="font-mono">{transaction.cheque_number || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Cheque Status</span>
                        <Badge variant="outline" className="capitalize">
                          {transaction.cheque_status || 'N/A'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}