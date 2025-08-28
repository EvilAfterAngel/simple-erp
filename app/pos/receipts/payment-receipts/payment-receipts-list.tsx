"use client";
import { useState, useEffect } from 'react'
import { ArrowDown, ArrowUp, Filter } from 'lucide-react'
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow,} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue,} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useRouter } from 'next/navigation'

// Import your API function (adjust the path as needed)
import { getPaymentReceipts } from "@/app/pos/receipts/payment-receipts/actions/paymentreceiptsactions"
import { formatCurrency, formatDate } from '@/lib/utils/utils';

interface PaymentReceipt {
  id: number
  receipt_number: string
  invoice_number: string
  customer: string
  branch: string
  amount: string
  payment_type_name: string
  issued_by: string
  issued_at: string
  notes: string | null
}

export default function PaymentReceipts() {
  const router = useRouter()
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [searchTerm, setSearchTerm] = useState('')
  const [paymentTypeFilter, setPaymentTypeFilter] = useState<string>('all')

  // Fetch data from API
  useEffect(() => {
    const fetchReceipts = async () => {
      try {
        setLoading(true)
        const response = await getPaymentReceipts()
        setReceipts(response.results)
      } catch (err) {
        setError('Failed to fetch payment receipts')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    fetchReceipts()
  }, [])

  // Get unique payment types for filter dropdown
  const paymentTypes = ['all', ...new Set(receipts.map(r => r.payment_type_name))]

  // Sort receipts by date
  const sortByDate = () => {
    const newDirection = sortDirection === 'asc' ? 'desc' : 'asc'
    setSortDirection(newDirection)
    
    setReceipts(prevReceipts => {
      return [...prevReceipts].sort((a, b) => {
        const dateA = new Date(a.issued_at).getTime()
        const dateB = new Date(b.issued_at).getTime()
        return newDirection === 'asc' ? dateA - dateB : dateB - dateA
      })
    })
  }

  // Filter receipts by payment type and search term
  const filterReceipts = (allReceipts: PaymentReceipt[]) => {
    let filtered = [...allReceipts]
    
    // Apply payment type filter
    if (paymentTypeFilter !== 'all') {
      filtered = filtered.filter(r => r.payment_type_name === paymentTypeFilter)
    }
    
    // Apply search term filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(r => 
        r.receipt_number.toLowerCase().includes(term) ||
        r.invoice_number.toLowerCase().includes(term) ||
        r.customer.toLowerCase().includes(term) ||
        r.branch.toLowerCase().includes(term) ||
        r.issued_by.toLowerCase().includes(term)
      )
    }
    
    // Apply current sort
    filtered.sort((a, b) => {
      const dateA = new Date(a.issued_at).getTime()
      const dateB = new Date(b.issued_at).getTime()
      return sortDirection === 'asc' ? dateA - dateB : dateB - dateA
    })
    
    return filtered
  }

  // Extract customer name from the string (removes balance info)
  const getCustomerName = (customerString: string) => {
    return customerString.split(' (Balance:')[0]
  }

  // Handle receipt click
  const handleReceiptClick = (id: number) => {
    router.push(`/pos/receipts/payment-receipts/${id}`)
  }

  // Filtered receipts
  const filteredReceipts = filterReceipts(receipts)

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Payment Receipts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <Input 
                placeholder="Search receipts..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              <Select 
                value={paymentTypeFilter}
                onValueChange={(value) => setPaymentTypeFilter(value)}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Payment Type" />
                </SelectTrigger>
                <SelectContent>
                  {paymentTypes.map(type => (
                    <SelectItem key={type} value={type}>
                      {type === 'all' ? 'All Payment Types' : type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {error && (
            <div className="text-red-500 mb-4">{error}</div>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Receipt #</TableHead>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Payment Type</TableHead>
                  <TableHead>Issued By</TableHead>
                  <TableHead>
                    <Button 
                      variant="ghost" 
                      onClick={sortByDate}
                      className="p-0 hover:bg-transparent"
                    >
                      Issued At
                      {sortDirection === 'asc' ? (
                        <ArrowUp className="ml-2 h-4 w-4" />
                      ) : (
                        <ArrowDown className="ml-2 h-4 w-4" />
                      )}
                    </Button>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  // Loading skeleton
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px] ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredReceipts.length > 0 ? (
                  filteredReceipts.map((receipt) => (
                    <TableRow key={receipt.id} className="hover:bg-muted/50 cursor-pointer">
                      <TableCell 
                        className="font-medium text-primary hover:underline"
                        onClick={() => handleReceiptClick(receipt.id)}
                      >
                        {receipt.receipt_number}
                      </TableCell>
                      <TableCell>{receipt.invoice_number}</TableCell>
                      <TableCell>{getCustomerName(receipt.customer)}</TableCell>
                      <TableCell>{receipt.branch}</TableCell>
                      <TableCell className="text-right">{formatCurrency(receipt.amount)}</TableCell>
                      <TableCell>{receipt.payment_type_name}</TableCell>
                      <TableCell>{receipt.issued_by.split(' (')[0]}</TableCell>
                      <TableCell>{formatDate(receipt.issued_at)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                      No receipts found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}