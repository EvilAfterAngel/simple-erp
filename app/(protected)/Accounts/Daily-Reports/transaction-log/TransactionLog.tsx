'use client';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { useDebounce } from 'use-debounce';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Search, Loader2, ArrowLeft } from 'lucide-react';
import { getAllBranches } from '@/app/(protected)/Settings/branch/actions/Branchactions';
import type { Branch } from '@/app/(protected)/Settings/branch/types/branchtypes';
import { PaginatedTransactions, PaymentType, Transaction } from './types/transaction-logTypes';
import { getAllPaymentTypes, getTransactions } from './actions/transaction-logActions';
import Link from 'next/link';

type DateRange = {
  from?: Date;
  to?: Date;
};

const TRANSACTION_TYPES = [
  { value: 'sale', label: 'Sale' },
  { value: 'refund', label: 'Refund' },
  { value: 'supplier_payment', label: 'Supplier Payment' },
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

const ITEMS_PER_PAGE = 20;

export default function TransactionLogPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingFilters, setIsLoadingFilters] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [selectedBranch, setSelectedBranch] = useState<string | undefined>(undefined);
  const [selectedTransactionType, setSelectedTransactionType] = useState<string | undefined>(undefined);
  const [selectedPaymentType, setSelectedPaymentType] = useState<string | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const router = useRouter();
  
  const [debouncedSearchTerm] = useDebounce(searchTerm, 500);

  useEffect(() => {
    const fetchFilterData = async () => {
      try {
        setIsLoadingFilters(true);
        const [branchesData, paymentTypesData] = await Promise.all([
          getAllBranches(),
          getAllPaymentTypes()
        ]);
        
        setBranches(Array.isArray(branchesData) ? branchesData : []);
        setPaymentTypes(Array.isArray(paymentTypesData) ? paymentTypesData : []);
        
      } catch (err) {
        setError('Failed to load filter data');
        console.error('Error fetching filter data:', err);
        setBranches([]);
        setPaymentTypes([]);
      } finally {
        setIsLoadingFilters(false);
      }
    };

    fetchFilterData();
  }, []);

  const fetchTransactions = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const queryParams: { [key: string]: string | number } = {
        page: currentPage,
        page_size: ITEMS_PER_PAGE,
      };
      if (debouncedSearchTerm) queryParams.search = debouncedSearchTerm;
      
      if (selectedBranch && selectedBranch !== 'all-branches') {
        queryParams.branch = selectedBranch;
      }
      if (selectedTransactionType && selectedTransactionType !== 'all-types') {
        queryParams.transaction_type = selectedTransactionType;
      }
      if (selectedPaymentType && selectedPaymentType !== 'all-payment-types') {
        queryParams.payment_type = selectedPaymentType;
      }
      
      if (dateRange?.from) queryParams.date_after = dateRange.from.toISOString().split('T')[0];
      if (dateRange?.to) queryParams.date_before = dateRange.to.toISOString().split('T')[0];

      const data: PaginatedTransactions = await getTransactions(queryParams);
      setTransactions(data.results);
      setTotalCount(data.count);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(`Failed to load transactions: ${errorMessage}`);
      console.error('Error fetching transactions:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearchTerm, selectedBranch, selectedTransactionType, selectedPaymentType, dateRange]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchTerm, selectedBranch, selectedTransactionType, selectedPaymentType, dateRange]);

  const clearFilters = () => {
    setSearchTerm('');
    setDateRange(undefined);
    setSelectedBranch(undefined);
    setSelectedTransactionType(undefined);
    setSelectedPaymentType(undefined);
  };

  const handleBranchChange = (value: string) => {
    setSelectedBranch(value === 'all-branches' ? undefined : value);
  };

  const handleTransactionTypeChange = (value: string) => {
    setSelectedTransactionType(value === 'all-types' ? undefined : value);
  };

  const handlePaymentTypeChange = (value: string) => {
    setSelectedPaymentType(value === 'all-payment-types' ? undefined : value);
  };

  const formatAmount = (amount: string): string => {
    const numericAmount = parseFloat(amount);
    return `TK ${numericAmount.toLocaleString('en-BD', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-BD', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };
  
const getDetailsText = (transaction: Transaction): string => {
  // Handle string source_object_display
  if (typeof transaction.source_object_display === 'string') {
    return transaction.source_object_display;
  }
  
  // Handle null or undefined
  if (!transaction.source_object_display) {
    return transaction.notes || 'No additional details';
  }
  
  // Handle object source_object_display
  const sourceObj = transaction.source_object_display;
  
  // First check for invoice payment (your main case based on the data)
  if ('invoice' in sourceObj && sourceObj.invoice) {
    // Check if invoice is an object with invoice_number property
    if (typeof sourceObj.invoice === 'object' && sourceObj.invoice !== null) {
      const invoice = sourceObj.invoice as any;
      if (invoice.invoice_number) {
        return `Payment for Invoice #${invoice.invoice_number}`;
      }
      if (invoice.id) {
        return `Payment for Invoice ID: ${invoice.id}`;
      }
    }
    // Check if invoice is just a number
    else if (typeof sourceObj.invoice === 'number') {
      return `Payment for Invoice ID: ${sourceObj.invoice}`;
    }
    // Check if invoice is a string
    else if (typeof sourceObj.invoice === 'string') {
      return `Payment for Invoice: ${sourceObj.invoice}`;
    }
  }
  
  // Check for purchase payment
  if ('purchase_order' in sourceObj && sourceObj.purchase_order) {
    if (typeof sourceObj.purchase_order === 'object' && sourceObj.purchase_order !== null) {
      const po = sourceObj.purchase_order as any;
      if (po.po_number) {
        return `Payment for PO #${po.po_number}`;
      }
    } else {
      return `Payment for PO #${sourceObj.purchase_order}`;
    }
  }
  
  // Check for petty cash expense name
  if ('name' in sourceObj && sourceObj.name) {
    return `Petty Cash: ${sourceObj.name}`;
  }
  
  // Check for amount field as fallback
  if ('amount' in sourceObj) {
    return `Transaction amount: ${sourceObj.amount}`;
  }
  
  // Priority 2: Transaction notes
  if (transaction.notes) {
    return transaction.notes;
  }

  // Priority 3: Supplier details
  if (transaction.supplier_details) {
    return `Transaction with supplier: ${transaction.supplier_details}`;
  }

  // Fallback
  return 'No additional details';
};
  
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  const startItem = totalCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, totalCount);

  const getPaginationItems = () => {
    const items = [];
    const maxVisiblePages = 5;
    
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    if (startPage > 1) {
      items.push(
        <PaginationItem key={1}>
          <PaginationLink onClick={() => setCurrentPage(1)}>1</PaginationLink>
        </PaginationItem>
      );
      if (startPage > 2) {
        items.push(<PaginationItem key="ellipsis1"><PaginationEllipsis /></PaginationItem>);
      }
    }
    for (let i = startPage; i <= endPage; i++) {
      items.push(
        <PaginationItem key={i}>
          <PaginationLink
            isActive={currentPage === i}
            onClick={() => setCurrentPage(i)}
          >
            {i}
          </PaginationLink>
        </PaginationItem>
      );
    }
    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        items.push(<PaginationItem key="ellipsis2"><PaginationEllipsis /></PaginationItem>);
      }
      items.push(
        <PaginationItem key={totalPages}>
          <PaginationLink onClick={() => setCurrentPage(totalPages)}>
            {totalPages}
          </PaginationLink>
        </PaginationItem>
      );
    }

    return items;
  };

  return (
    <div className="container mx-auto py-6">
      <div className="flex items-center justify-between">
                <Button variant="outline" size="sm" asChild className="mb-4">
                    {/* NOTE: This implementation uses a static Link to navigate back to /Sale */}
                    <Link href="/Accounts/daily-reports">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                    </Link>
                </Button>
            </div>
      <Card>
        <CardHeader>
          <CardTitle>Transaction Log</CardTitle>
          <CardDescription>
            View and filter all transaction records
          </CardDescription>
        </CardHeader>        
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
            <div className="lg:col-span-2 relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>            
            <Select
              value={selectedBranch || 'all-branches'}
              onValueChange={handleBranchChange}
              disabled={isLoadingFilters}
            >
              <SelectTrigger>
                <SelectValue placeholder="Branch" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-branches">All Branches</SelectItem>
                {Array.isArray(branches) && branches.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id.toString()}>
                    {branch.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={selectedTransactionType || 'all-types'}
              onValueChange={handleTransactionTypeChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-types">All Types</SelectItem>
                {TRANSACTION_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select
              value={selectedPaymentType || 'all-payment-types'}
              onValueChange={handlePaymentTypeChange}
              disabled={isLoadingFilters}
            >
              <SelectTrigger>
                <SelectValue placeholder="Payment Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-payment-types">All Payment Types</SelectItem>
                {Array.isArray(paymentTypes) && paymentTypes.map((paymentType) => (
                  <SelectItem key={paymentType.id} value={paymentType.id.toString()}>
                    {paymentType.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button
              variant="outline"
              onClick={clearFilters}
              className="w-full"
            >
              Clear Filters
            </Button>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>User</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="flex items-center justify-center">
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Loading transactions...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-destructive">
                      {error}
                    </TableCell>
                  </TableRow>
                ) : transactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      No transactions found.
                    </TableCell>
                  </TableRow>
                ) : (
                  transactions.map((transaction) => (
                    <TableRow 
                      key={transaction.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => router.push(`/Accounts/daily-reports/transaction-log/${transaction.id}`)}
                    >
                      <TableCell className="whitespace-nowrap">
                        {formatDate(transaction.date)}
                      </TableCell>
                      <TableCell>{transaction.branch.name}</TableCell>
                      <TableCell className="capitalize">
                        {transaction.transaction_type.replace(/_/g, ' ')}
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {getDetailsText(transaction)}
                      </TableCell>
                      <TableCell className="font-medium text-right">
                        {formatAmount(transaction.amount)}
                      </TableCell>
                      <TableCell>
                        {transaction.user?.email || '-'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-sm text-muted-foreground">
            Showing {startItem}-{endItem} of {totalCount} transactions
          </div>          
          {totalPages > 1 && (
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
                {getPaginationItems()}
                <PaginationItem>
                  <PaginationNext
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}