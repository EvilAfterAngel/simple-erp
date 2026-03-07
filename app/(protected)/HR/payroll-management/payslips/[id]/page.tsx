"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";
import dynamic from 'next/dynamic';
import { pdf } from '@react-pdf/renderer';

// Dynamically import the PDF components
const PDFViewer = dynamic(
  () => import('@react-pdf/renderer').then((mod) => mod.PDFViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading PDF viewer...</p>
        </div>
      </div>
    )
  }
);

// Import the PayslipPDF component
import { PayslipPDF } from "../../components/PayslipPDF";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle,} from "@/components/ui/alert-dialog";
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle,DialogTrigger,} from "@/components/ui/dialog";

// Icons
import { ArrowLeft,Download,Printer,Copy,Eye,FileText,User,DollarSign,Percent,Calendar,Clock,TrendingUp,TrendingDown,Wallet,Banknote,Building,Briefcase,Mail,Phone,CheckCircle,XCircle,
  Loader2,AlertCircle,Calculator,FileDigit,Receipt,CreditCard,History,ChevronRight,ChevronDown,ChevronUp,} from "lucide-react";

// Server Actions
import { getPayslipById, markPayslipAsPaid, cancelPayslip, getPaymentBankAccounts } from "../../actions/payroll-actions";
import { Payslip, BankAccount, MarkAsPaidPayload } from "../../types/payroll-types";
import { MONTH_NAMES } from "../../types/payroll-types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";


interface PageProps {
  params: Promise<{ id: string }>;
}

export default function PayslipDetailPage({ params }: PageProps) {
  const router = useRouter();
  const { can, user } = useAuth();
  const [payslip, setPayslip] = useState<Payslip | null>(null);
  const [loading, setLoading] = useState(true);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    earnings: false,
    deductions: false,
    attendance: false,
  });
  
  // PDF related states
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isClient, setIsClient] = useState(false);
  
  // Payment form state
  const [paymentData, setPaymentData] = useState<MarkAsPaidPayload>({
    bank_account_id: 0,
    payment_date: new Date().toISOString().split('T')[0],
  });

  // Unwrap params
  const unwrappedParams = use(params);
  const payslipId = unwrappedParams.id;

  useEffect(() => {
    setIsClient(true);
    fetchPayslip();
    if (can("change")) {
      fetchBankAccounts();
    }
  }, [payslipId, can]);

  const fetchPayslip = async () => {
    try {
      setLoading(true);
      const data = await getPayslipById(parseInt(payslipId));
      
      // Security check: Non-admin users can only view their own payslips
      if (!can("view") && data.employee.id !== user?.id) {
        toast.error("Access denied");
        router.push("/HR/payroll-management/payslips");
        return;
      }
      
      setPayslip(data);
    } catch (error) {
      toast.error("Failed to load payslip");
      router.push("/HR/payroll-management/payslips");
    } finally {
      setLoading(false);
    }
  };

  const fetchBankAccounts = async () => {
    try {
      const accounts = await getPaymentBankAccounts();
      setBankAccounts(accounts);
      if (accounts.length > 0) {
        setPaymentData(prev => ({ 
          ...prev, 
          bank_account_id: accounts[0].id 
        }));
      }
    } catch (error) {
      console.error("Failed to load bank accounts:", error);
    }
  };

  const handleProcessPayment = async () => {
    if (!payslip || !can("change")) return;
    
    if (!paymentData.bank_account_id) {
      toast.error("Please select a bank account");
      return;
    }
    
    setIsProcessingPayment(true);
    try {
      await markPayslipAsPaid(payslip.id, paymentData);
      toast.success("Payment processed successfully");
      setPaymentDialogOpen(false);
      fetchPayslip(); // Refresh to show updated status
    } catch (error) {
      toast.error(`Failed to process payment: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleCancelPayslip = async () => {
    if (!payslip || !can("change")) return;
    
    setIsCanceling(true);
    try {
      await cancelPayslip(payslip.id);
      toast.success("Payslip cancelled successfully");
      setCancelDialogOpen(false);
      fetchPayslip(); // Refresh to show updated status
    } catch (error) {
      toast.error(`Failed to cancel payslip: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsCanceling(false);
    }
  };

  const formatCurrency = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  };

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      PENDING: "bg-yellow-100 text-yellow-800 border-yellow-200",
      GENERATED: "bg-blue-100 text-blue-800 border-blue-200",
      PAID: "bg-green-100 text-green-800 border-green-200",
      CANCELED: "bg-red-100 text-red-800 border-red-200",
      CANCELLED: "bg-red-100 text-red-800 border-red-200",
    };
    
    const icons: Record<string, React.ReactNode> = {
      PENDING: <Clock className="h-3 w-3" />,
      GENERATED: <FileText className="h-3 w-3" />,
      PAID: <CheckCircle className="h-3 w-3" />,
      CANCELED: <XCircle className="h-3 w-3" />,
      CANCELLED: <XCircle className="h-3 w-3" />,
    };
    
    const labels: Record<string, string> = {
      PENDING: "Pending",
      GENERATED: "Generated",
      PAID: "Paid",
      CANCELED: "Cancelled",
      CANCELLED: "Cancelled",
    };
    
    return (
      <Badge variant="outline" className={`flex items-center gap-1 ${colors[status] || 'bg-gray-100'}`}>
        {icons[status]}
        {labels[status] || status}
      </Badge>
    );
  };

  const generatePDF = async () => {
    if (!payslip) return;
    
    setIsGeneratingPDF(true);
    try {
      const blob = await pdf(
        <PayslipPDF 
          payslip={payslip} 
          logoData={{
            companyName: "Your Company Name",
            address: "123 Business Street, City, Country",
            phone: "+1 (123) 456-7890",
            email: "hr@company.com",
          }}
        />
      ).toBlob();
      
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `payslip-${payslip.employee.emp_id}-${payslip.period.year}-${payslip.period.month}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("PDF downloaded successfully!");
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error("Failed to generate PDF. Please try again.");
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
            <p className="mt-4 text-muted-foreground">Loading payslip details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!payslip) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Payslip Not Found</h2>
          <p className="text-muted-foreground mb-6">
            The requested payslip does not exist or has been deleted.
          </p>
          <Button asChild>
            <Link href="/HR/payroll-management/payslips">
              Back to Payslips
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  // Calculate totals for display
  const allowances = payslip.allowances || {};
  const deductions = payslip.deductions || {};
  
  const totalAllowances = Object.values(allowances).reduce((sum: number, item: any) => 
    sum + parseFloat(item.amount || "0"), 0
  );
  
  const totalDeductions = Object.values(deductions).reduce((sum: number, item: any) => 
    sum + parseFloat(item.amount || "0"), 0
  ) + parseFloat(payslip.unpaid_leave_deduction || "0");

  return (
    <div className="container mx-auto p-6">
      <Toaster />
      
      {/* Header */}
      <div className="flex flex-col gap-6 mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/HR/payroll-management/payslips">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Payslips
              </Link>
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Payslip Details</h1>
              <p className="text-muted-foreground">
                View and manage employee payslip for {MONTH_NAMES[payslip.period.month - 1]} {payslip.period.year}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowPdfPreview(true)}>
              <Eye className="mr-2 h-4 w-4" />
              Preview PDF
            </Button>
            
            <Button 
              variant="outline" 
              onClick={generatePDF}
              disabled={isGeneratingPDF}
            >
              {isGeneratingPDF ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              {isGeneratingPDF ? 'Generating...' : 'Download PDF'}
            </Button>
            
            <Button variant="outline" onClick={() => copyToClipboard(window.location.href)}>
              <Copy className="mr-2 h-4 w-4" />
              Share
            </Button>

            {can("change") && payslip.status === "GENERATED" && (
              <Button onClick={() => setPaymentDialogOpen(true)}>
                <Banknote className="mr-2 h-4 w-4" />
                Pay Now
              </Button>
            )}

            {can("change") && payslip.status !== "PAID" && payslip.status !== "CANCELED" && (
              <Button variant="destructive" onClick={() => setCancelDialogOpen(true)}>
                <XCircle className="mr-2 h-4 w-4" />
                Cancel
              </Button>
            )}
          </div>
        </div>

        {/* Status Banner */}
        <div className={`p-4 rounded-lg border ${
          payslip.status === 'PAID' ? 'bg-green-50 border-green-200' :
          payslip.status === 'GENERATED' ? 'bg-blue-50 border-blue-200' :
          payslip.status === 'CANCELED' ? 'bg-red-50 border-red-200' :
          'bg-yellow-50 border-yellow-200'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {payslip.status === 'PAID' ? (
                <CheckCircle className="h-6 w-6 text-green-600" />
              ) : payslip.status === 'GENERATED' ? (
                <FileText className="h-6 w-6 text-blue-600" />
              ) : payslip.status === 'CANCELED' ? (
                <XCircle className="h-6 w-6 text-red-600" />
              ) : (
                <Clock className="h-6 w-6 text-yellow-600" />
              )}
              <div>
                <h3 className="font-semibold">Status: {getStatusBadge(payslip.status)}</h3>
                <p className="text-sm text-muted-foreground">
                  {payslip.status === 'PAID' && `Paid on ${formatDate(payslip.payment_date)}`}
                  {payslip.status === 'GENERATED' && 'Ready for payment processing'}
                  {payslip.status === 'CANCELED' && 'This payslip has been cancelled'}
                  {payslip.status === 'PENDING' && 'Pending calculation'}
                </p>
              </div>
            </div>
            
            {payslip.transaction && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/transactions/${payslip.transaction.id}`}>
                  <Eye className="mr-2 h-4 w-4" />
                  View Transaction
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Employee & Period Info */}
        <div className="lg:col-span-1 space-y-6">
          {/* Employee Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Employee Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <User className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{payslip.employee.full_name}</h3>
                  <p className="text-sm text-muted-foreground">ID: {payslip.employee.emp_id}</p>
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{payslip.employee.email || 'No email'}</span>
                </div>

                <div className="flex items-center gap-2">
                  <Building className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">
                    {(payslip.employee.branch as any)?.name || 
                     (typeof payslip.employee.branch === 'string' ? payslip.employee.branch : 'No branch')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">
                    {(payslip.employee.department as any)?.department_name || 
                     (typeof payslip.employee.department === 'string' ? payslip.employee.department : 'No department')}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Period Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Payroll Period
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Month & Year</span>
                <span className="font-semibold">
                  {MONTH_NAMES[payslip.period.month - 1]} {payslip.period.year}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Period Status</span>
                <Badge variant={payslip.period.is_locked ? "destructive" : "secondary"}>
                  {payslip.period.is_locked ? "Locked" : "Open"}
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Days in Month</span>
                <span className="font-semibold">{payslip.total_working_days || 0}</span>
              </div>
            </CardContent>
          </Card>

          {/* Quick Summary Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Quick Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Basic Salary</span>
                <span className="font-medium">{formatCurrency(payslip.basic_salary_snapshot || "0")}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Allowances</span>
                <span className="font-medium text-green-600">+ {formatCurrency(totalAllowances)}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Deductions</span>
                <span className="font-medium text-red-600">- {formatCurrency(totalDeductions)}</span>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <span className="font-semibold">Net Pay</span>
                <span className="text-2xl font-bold text-primary">
                  {formatCurrency(payslip.net_pay || "0")}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Salary Breakdown */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="breakdown">
            <TabsList className="grid grid-cols-3">
              <TabsTrigger value="breakdown">
                <Calculator className="mr-2 h-4 w-4" />
                Salary Breakdown
              </TabsTrigger>
              <TabsTrigger value="attendance">
                <Clock className="mr-2 h-4 w-4" />
                Attendance
              </TabsTrigger>
              <TabsTrigger value="history">
                <History className="mr-2 h-4 w-4" />
                History
              </TabsTrigger>
            </TabsList>

            {/* Salary Breakdown Tab */}
            <TabsContent value="breakdown" className="space-y-6">
              {/* Earnings Section */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between cursor-pointer" onClick={() => toggleSection('earnings')}>
                    <CardTitle className="flex items-center gap-2 text-green-700">
                      <TrendingUp className="h-5 w-5" />
                      Earnings & Allowances
                    </CardTitle>
                    {expandedSections.earnings ? <ChevronUp /> : <ChevronDown />}
                  </div>
                  <CardDescription>
                    Total: <span className="font-semibold">{formatCurrency(parseFloat(payslip.gross_earnings || "0"))}</span>
                  </CardDescription>
                </CardHeader>
                
                {expandedSections.earnings && (
                  <CardContent className="space-y-4">
                    {/* Basic Salary */}
                    <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-100">
                          <DollarSign className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <div className="font-medium">Basic Salary</div>
                          <div className="text-xs text-muted-foreground">Monthly fixed salary</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{formatCurrency(payslip.basic_salary_snapshot || "0")}</div>
                      </div>
                    </div>

                    {/* Overtime Pay */}
                    {parseFloat(payslip.overtime_pay || "0") > 0 && (
                      <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-amber-100">
                            <Clock className="h-4 w-4 text-amber-600" />
                          </div>
                          <div>
                            <div className="font-medium">Overtime Pay</div>
                            <div className="text-xs text-muted-foreground">
                              {payslip.overtime_hours} hours @ {formatCurrency(payslip.overtime_rate_snapshot || "0")}/hour
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">+ {formatCurrency(payslip.overtime_pay || "0")}</div>
                        </div>
                      </div>
                    )}

                    {/* Bonus */}
                    {parseFloat(payslip.bonus || "0") > 0 && (
                      <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-green-100">
                            <Gift className="h-4 w-4 text-green-600" />
                          </div>
                          <div>
                            <div className="font-medium">Festival Bonus</div>
                            <div className="text-xs text-muted-foreground">Additional festival bonus</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">+ {formatCurrency(payslip.bonus || "0")}</div>
                        </div>
                      </div>
                    )}

                    {/* Allowances */}
                    {Object.entries(allowances).map(([key, allowance]: [string, any]) => (
                      <div key={key} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-green-100">
                            <Plus className="h-4 w-4 text-green-600" />
                          </div>
                          <div>
                            <div className="font-medium">{key}</div>
                            <div className="text-xs text-muted-foreground">
                              {allowance.is_percentage ? `${allowance.rule_value}% of basic` : 'Fixed amount'}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">+ {formatCurrency(allowance.amount || "0")}</div>
                        </div>
                      </div>
                    ))}

                    {/* Total Earnings */}
                    <div className="flex items-center justify-between p-4 border-t font-bold">
                      <span>Total Earnings</span>
                      <span className="text-green-700 text-lg">
                        {formatCurrency(payslip.gross_earnings || "0")}
                      </span>
                    </div>
                  </CardContent>
                )}
              </Card>

              {/* Deductions Section */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between cursor-pointer" onClick={() => toggleSection('deductions')}>
                    <CardTitle className="flex items-center gap-2 text-red-700">
                      <TrendingDown className="h-5 w-5" />
                      Deductions
                    </CardTitle>
                    {expandedSections.deductions ? <ChevronUp /> : <ChevronDown />}
                  </div>
                  <CardDescription>
                    Total: <span className="font-semibold">{formatCurrency(payslip.total_deductions || "0")}</span>
                  </CardDescription>
                </CardHeader>
                
                {expandedSections.deductions && (
                  <CardContent className="space-y-4">
                    {/* Income Tax */}
                    {deductions.Income_Tax && (
                      <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-red-100">
                            <Percent className="h-4 w-4 text-red-600" />
                          </div>
                          <div>
                            <div className="font-medium">Income Tax</div>
                            <div className="text-xs text-muted-foreground">Government income tax</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">- {formatCurrency(deductions.Income_Tax.amount || "0")}</div>
                        </div>
                      </div>
                    )}

                    {/* Provident Fund */}
                    {deductions.Provident_Fund && (
                      <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-purple-100">
                            <Wallet className="h-4 w-4 text-purple-600" />
                          </div>
                          <div>
                            <div className="font-medium">Provident Fund</div>
                            <div className="text-xs text-muted-foreground">Employee contribution</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">- {formatCurrency(deductions.Provident_Fund.amount || "0")}</div>
                        </div>
                      </div>
                    )}

                    {/* Other Deductions */}
                    {Object.entries(deductions)
                      .filter(([key]) => !['Income_Tax', 'Provident_Fund'].includes(key))
                      .map(([key, deduction]: [string, any]) => (
                        <div key={key} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-red-100">
                              <Minus className="h-4 w-4 text-red-600" />
                            </div>
                            <div>
                              <div className="font-medium">{key.replace('_', ' ')}</div>
                              <div className="text-xs text-muted-foreground">
                                {deduction.is_percentage ? `${deduction.rule_value}% of basic` : 'Fixed amount'}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold">- {formatCurrency(deduction.amount || "0")}</div>
                          </div>
                        </div>
                      ))}

                    {/* Unpaid Leave Deduction */}
                    {parseFloat(payslip.unpaid_leave_deduction || "0") > 0 && (
                      <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-amber-100">
                            <Calendar className="h-4 w-4 text-amber-600" />
                          </div>
                          <div>
                            <div className="font-medium">Unpaid Leave Deduction</div>
                            <div className="text-xs text-muted-foreground">
                              {payslip.unpaid_leave_days} day(s) unpaid
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">- {formatCurrency(payslip.unpaid_leave_deduction || "0")}</div>
                        </div>
                      </div>
                    )}

                    {/* Shortage Deduction */}
                    {payslip.shortage_hours && parseFloat(payslip.shortage_hours || "0") > 0 && (
                      <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-orange-100">
                            <Clock className="h-4 w-4 text-orange-600" />
                          </div>
                          <div>
                            <div className="font-medium">Shortage Hours Deduction</div>
                            <div className="text-xs text-muted-foreground">
                              {payslip.shortage_hours} hour(s) shortage
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">- {formatCurrency(
                            (parseFloat(payslip.shortage_hours || "0") * parseFloat(payslip.overtime_rate_snapshot || "0")) / 
                            parseFloat((payslip as any).overtime_multiplier || "1.5")
                          )}</div>
                        </div>
                      </div>
                    )}

                    {/* Total Deductions */}
                    <div className="flex items-center justify-between p-4 border-t font-bold">
                      <span>Total Deductions</span>
                      <span className="text-red-700 text-lg">
                        - {formatCurrency(payslip.total_deductions || "0")}
                      </span>
                    </div>
                  </CardContent>
                )}
              </Card>

              {/* Net Pay Summary */}
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                        <Wallet className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold">Net Payable Amount</h3>
                        <p className="text-sm text-muted-foreground">
                          Amount to be transferred to employee
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-3xl font-bold text-primary">
                        {formatCurrency(payslip.net_pay || "0")}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        In words: {/* You can add number-to-words function here */}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Attendance Tab */}
            <TabsContent value="attendance" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Attendance Summary
                  </CardTitle>
                  <CardDescription>
                    Work hours and attendance for this period
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 border rounded-lg text-center">
                      <div className="text-sm text-muted-foreground">Total Working Days</div>
                      <div className="text-2xl font-bold mt-2">{payslip.total_working_days || 0}</div>
                    </div>
                    
                    <div className="p-4 border rounded-lg text-center">
                      <div className="text-sm text-muted-foreground">Present Days</div>
                      <div className="text-2xl font-bold mt-2 text-green-600">{payslip.present_days || 0}</div>
                    </div>
                    
                    <div className="p-4 border rounded-lg text-center">
                      <div className="text-sm text-muted-foreground">Unpaid Leave</div>
                      <div className="text-2xl font-bold mt-2 text-red-600">{payslip.unpaid_leave_days || 0}</div>
                    </div>
                    
                    <div className="p-4 border rounded-lg text-center">
                      <div className="text-sm text-muted-foreground">Overtime Hours</div>
                      <div className="text-2xl font-bold mt-2 text-amber-600">{payslip.overtime_hours || 0}</div>
                    </div>
                  </div>

                  {/* Overtime Calculation */}
                  {parseFloat(payslip.overtime_hours || "0") > 0 && (
                    <div className="mt-6 p-4 bg-amber-50 rounded-lg border border-amber-200">
                      <h4 className="font-semibold text-amber-800 mb-2">Overtime Calculation</h4>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="text-amber-600">Hourly Rate</div>
                          <div>{formatCurrency(
                            parseFloat(payslip.basic_salary_snapshot || "0") / 
                            (parseFloat(payslip.total_working_days?.toString() || "26") * 8)
                          )}</div>
                        </div>
                        <div>
                          <div className="text-amber-600">Overtime Rate (1.5x)</div>
                          <div>{formatCurrency(payslip.overtime_rate_snapshot || "0")}/hour</div>
                        </div>
                        <div>
                          <div className="text-amber-600">Total Overtime Hours</div>
                          <div>{payslip.overtime_hours} hours</div>
                        </div>
                        <div>
                          <div className="text-amber-600">Total Overtime Pay</div>
                          <div className="font-semibold">{formatCurrency(payslip.overtime_pay || "0")}</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Shortage Hours */}
                  {payslip.shortage_hours && parseFloat(payslip.shortage_hours || "0") > 0 && (
                    <div className="mt-4 p-4 bg-red-50 rounded-lg border border-red-200">
                      <h4 className="font-semibold text-red-800 mb-2">Shortage Hours</h4>
                      <div className="text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-red-600">Total Shortage Hours</span>
                          <span className="font-semibold">{payslip.shortage_hours} hours</span>
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-red-600">Deduction Amount</span>
                          <span className="font-semibold">
                            - {formatCurrency(
                              (parseFloat(payslip.shortage_hours || "0") * 
                              parseFloat(payslip.overtime_rate_snapshot || "0")) / 
                              parseFloat((payslip as any).overtime_multiplier || "1.5")
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* History Tab */}
            <TabsContent value="history" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Payslip History
                  </CardTitle>
                  <CardDescription>
                    Timeline of this payslip
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
                        <FileText className="h-4 w-4 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Payslip Generated</span>
                          <span className="text-sm text-muted-foreground">
                            {payslip.created_at ? new Date(payslip.created_at).toLocaleString() : "N/A"}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Initial calculation and generation
                        </p>
                      </div>
                    </div>

                    {payslip.status === "PAID" && payslip.payment_date && (
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="font-medium">Payment Processed</span>
                            <span className="text-sm text-muted-foreground">
                              {formatDate(payslip.payment_date)}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            Amount paid to employee
                          </p>
                        </div>
                      </div>
                    )}

                    {payslip.status === "CANCELED" && (
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100">
                          <XCircle className="h-4 w-4 text-red-600" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="font-medium">Payslip Cancelled</span>
                            <span className="text-sm text-muted-foreground">
                              {payslip.updated_at ? new Date(payslip.updated_at).toLocaleString() : "N/A"}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            This payslip has been cancelled
                          </p>
                        </div>
                      </div>
                    )}

                    {payslip.transaction && (
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100">
                          <CreditCard className="h-4 w-4 text-purple-600" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="font-medium">Financial Transaction</span>
                            <span className="text-sm text-muted-foreground">
                              Transaction #{payslip.transaction.id}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            Linked to accounting system
                          </p>
                          <Button variant="outline" size="sm" asChild className="mt-2">
                            <Link href={`/transactions/${payslip.transaction.id}`}>
                              View Transaction Details
                            </Link>
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* PDF Preview Dialog */}
      <Dialog open={showPdfPreview} onOpenChange={setShowPdfPreview}>
        <DialogContent className="max-w-6xl h-[90vh]">
          <DialogHeader>
            <DialogTitle>Payslip Preview</DialogTitle>
            <DialogDescription>
              Previewing payslip for {payslip?.employee.full_name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-grow">
            {isClient && payslip ? (
              <PDFViewer className="w-full h-full">
                <PayslipPDF 
                  payslip={payslip}
                  logoData={{
                    companyName: "Your Company Name",
                    address: "123 Business Street, City, Country",
                    phone: "+1 (123) 456-7890",
                    email: "hr@company.com",
                  }}
                />
              </PDFViewer>
            ) : (
              <div className="flex items-center justify-center h-full">
                <p className="text-gray-600">Loading PDF preview...</p>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowPdfPreview(false)}
            >
              Close
            </Button>
            <Button 
              onClick={generatePDF} 
              disabled={isGeneratingPDF}
            >
              {isGeneratingPDF && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Download PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Process Payment</DialogTitle>
            <DialogDescription>
              Confirm payment for {payslip?.employee.full_name}'s payslip
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="p-4 bg-muted rounded-lg">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground">Employee</div>
                  <div className="font-medium">{payslip?.employee.full_name}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Net Pay</div>
                  <div className="font-medium text-lg">
                    {payslip && formatCurrency(parseFloat(payslip.net_pay || "0"))}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Period</div>
                  <div className="font-medium">
                    {payslip && `${MONTH_NAMES[payslip.period.month - 1]} ${payslip.period.year}`}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Basic Salary</div>
                  <div className="font-medium">
                    {payslip && formatCurrency(parseFloat(payslip.basic_salary_snapshot || "0"))}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Bank Account *</label>
              <Select
                value={paymentData.bank_account_id?.toString() || ""}
                onValueChange={(value) => setPaymentData(prev => ({ 
                  ...prev, 
                  bank_account_id: parseInt(value) || 0 
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select bank account" />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((account) => (
                    <SelectItem key={account.id} value={account.id.toString()}>
                      {account.account_name} ({account.bank_name}) - Balance: {formatCurrency(parseFloat(account.balance || "0"))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Ensure sufficient balance before processing payment.
              </p>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Payment Date *</label>
              <Input
                type="date"
                value={paymentData.payment_date}
                onChange={(e) => setPaymentData(prev => ({ 
                  ...prev, 
                  payment_date: e.target.value 
                }))}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPaymentDialogOpen(false)}
              disabled={isProcessingPayment}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleProcessPayment}
              disabled={isProcessingPayment || !paymentData.bank_account_id}
            >
              {isProcessingPayment && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm & Process Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              Cancel Payslip
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-4">
              <p className="font-medium">
                Are you sure you want to cancel the payslip for <strong>{payslip?.employee.full_name}</strong>?
              </p>

              <div className="rounded-lg bg-red-50 p-4 border border-red-200">
                <p className="text-sm font-medium text-red-800 mb-2">This action will:</p>
                <ul className="text-sm text-red-700 list-disc pl-4 space-y-1">
                  <li>Mark this payslip as cancelled</li>
                  <li>Remove it from payment processing queue</li>
                  <li>Prevent any future payments on this payslip</li>
                  <li>Require a new payslip to be generated for payment</li>
                  <li>Cannot be undone</li>
                </ul>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <p className="text-sm font-medium mb-1">Payslip Details:</p>
                <p className="text-sm">Employee: {payslip?.employee.full_name} ({payslip?.employee.emp_id})</p>
                <p className="text-sm">Period: {payslip && `${MONTH_NAMES[payslip.period.month - 1]} ${payslip.period.year}`}</p>
                <p className="text-sm">Net Pay: {payslip && formatCurrency(parseFloat(payslip.net_pay || "0"))}</p>
                <p className="text-sm">Current Status: {payslip?.status}</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCanceling}>Keep Payslip</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelPayslip}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
              disabled={isCanceling}
            >
              {isCanceling && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Cancel Payslip
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Action Footer */}
      <div className="mt-8 flex justify-between items-center pt-6 border-t">
        <div className="text-sm text-muted-foreground">
          Payslip ID: <code className="bg-muted px-2 py-1 rounded">{payslip.id}</code>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" asChild>
            <Link href={`/HR/payroll-management/payslips`}>
              Back to All Payslips
            </Link>
          </Button>

          <Button 
            variant="outline" 
            onClick={() => setShowPdfPreview(true)}
          >
            <Eye className="mr-2 h-4 w-4" />
            Preview PDF
          </Button>

          <Button 
            variant="outline" 
            onClick={generatePDF}
            disabled={isGeneratingPDF}
          >
            {isGeneratingPDF ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            {isGeneratingPDF ? 'Generating...' : 'Download PDF'}
          </Button>

          {can("change") && payslip.status === "GENERATED" && (
            <Button onClick={() => setPaymentDialogOpen(true)}>
              <Banknote className="mr-2 h-4 w-4" />
              Process Payment
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// Add missing icon component
const Gift = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
  </svg>
);

// Add missing icon component
const Plus = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);

// Add missing icon component
const Minus = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
  </svg>
);