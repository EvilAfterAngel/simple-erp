// app/(protected)/Reports/projects/project.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, ArrowLeft, RefreshCw, Building, Download } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { formatCurrency, formatDate } from '@/lib/utils/utils';
import { toast } from 'sonner';

// Import permission components
import { useAuth } from '@/context/AuthContext';
import { Can } from '@/components/Can';

import { 
    getProjectDetails,
    getProjectTransactions,
    getAllProjectsForReport,
} from "@/app/(protected)/Accounts/reports/actions/actions";
import { 
    ProjectDetailsReport,
    ProjectTransaction,
    RequisitionSummary,
    RequisitionDetails
} from '@/app/(protected)/Accounts/reports/types/Types';

// ===================================================================
// Helper Components
// ===================================================================
const InfoItem = ({ label, value }: { label: string, value: React.ReactNode }) => (
    <div>
        <h4 className="text-sm font-medium text-muted-foreground">{label}</h4>
        <div className="text-lg font-semibold">{value}</div>
    </div>
);

const StatCard = ({ title, value, isCurrency, className }: { title: string, value: number, isCurrency?: boolean, className?: string }) => (
    <div className="p-4 bg-secondary/50 rounded-lg">
        <h4 className="text-sm font-medium text-muted-foreground">{title}</h4>
        <p className={`text-2xl font-bold ${className}`}>
            {isCurrency ? formatCurrency(value) : value.toLocaleString()}
        </p>
    </div>
);

// ===================================================================
// 1. Project Details Component
// ===================================================================
const ProjectDetails = ({ report }: { report: ProjectDetailsReport }) => {
    return (
        <div className="space-y-6">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <Building className="h-5 w-5 text-primary" />
                            Project Overview: {report.name}
                        </CardTitle>
                        <CardDescription>{report.description}</CardDescription>
                    </div>
                    <Can perform="export_project_report">
                        <Button variant="outline" size="sm">
                            <Download className="h-4 w-4 mr-2" />
                            Export
                        </Button>
                    </Can>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <InfoItem label="Status" value={<Badge variant={report.status === 'Completed' ? 'default' : 'secondary'}>{report.status}</Badge>} />
                        <InfoItem label="Creator" value={report.creator} />
                        <InfoItem label="Funding Source" value={report.funding_source || 'N/A'} />
                        <InfoItem label="Created At" value={formatDate(report.created_at)} />
                        <div className="col-span-2 md:col-span-4">
                            <h4 className="text-sm font-medium mb-1">Members</h4>
                            <div className="flex flex-wrap gap-2">
                                {report.members.map(member => <Badge key={member} variant="outline">{member}</Badge>)}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Financial Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-4">
                        <StatCard title="Total Income" value={report.total_income} isCurrency />
                        <StatCard title="Total Expense" value={report.total_expense} isCurrency className="text-red-600" />
                        <StatCard title="Net Profit/Loss" value={report.net_profit_loss} isCurrency className={report.net_profit_loss >= 0 ? "text-green-600" : "text-red-600"} />
                        <StatCard title="Account Balance" value={report.project_account_balance} isCurrency className="text-blue-600" />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Requisitions Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {report.requisitions_summary.map((summary: RequisitionSummary) => (
                            <div key={summary.status} className="flex justify-between items-center border-b last:border-0 py-2">
                                <div>
                                    <p className="font-medium">{summary.status}</p>
                                    <p className="text-xs text-muted-foreground">{summary.count} requisitions</p>
                                </div>
                                <p className="font-semibold">{formatCurrency(summary.total_requested)}</p>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

// ===================================================================
// 2. Project Transactions Component
// ===================================================================
const ProjectTransactions = ({ transactions }: { transactions: ProjectTransaction[] }) => {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Financial Transactions</CardTitle>
                    <CardDescription>Detailed log of all income and expense transactions for the project.</CardDescription>
                </div>
                <Can perform="export_project_transactions">
                    <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-2" />
                        Export
                    </Button>
                </Can>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader className="bg-secondary/50">
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Title/Notes</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead>Payment Type</TableHead>
                            <TableHead>Created By</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {transactions.map((tx) => (
                            <TableRow key={tx.entry_id} className={tx.entry_type === 'Expense' ? 'bg-red-50/30' : ''}>
                                <TableCell>{formatDate(tx.created_at)}</TableCell>
                                <TableCell>
                                    <Badge variant={tx.entry_type === 'Expense' ? 'destructive' : 'default'}>
                                        {tx.entry_type}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <p className="font-medium">{tx.title}</p>
                                    <p className="text-xs text-muted-foreground">{tx.transaction_notes}</p>
                                </TableCell>
                                <TableCell className={`text-right font-semibold ${tx.entry_type === 'Expense' ? 'text-red-600' : 'text-green-600'}`}>
                                    {formatCurrency(tx.amount)}
                                </TableCell>
                                <TableCell>{tx.payment_type}</TableCell>
                                <TableCell>{tx.created_by}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
};

// ===================================================================
// 3. Budget Requisitions Component
// ===================================================================
const BudgetRequisitions = ({ requisitions }: { requisitions: RequisitionDetails[] }) => {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Budget Requisitions</CardTitle>
                    <CardDescription>All fund requests associated with the project.</CardDescription>
                </div>
                <Can perform="export_project_requisitions">
                    <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-2" />
                        Export
                    </Button>
                </Can>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader className="bg-secondary/50">
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Title</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead>Requested By</TableHead>
                            <TableHead>Approved By</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {requisitions.map((req) => (
                            <TableRow key={req.id}>
                                <TableCell>{formatDate(req.created_at)}</TableCell>
                                <TableCell className="font-medium">{req.title}</TableCell>
                                <TableCell>
                                    <Badge variant={
                                        req.status === 'Approved' ? 'default' :
                                        req.status === 'Pending' ? 'secondary' : 'destructive'
                                    }>
                                        {req.status}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right font-semibold">{formatCurrency(req.requested_amount)}</TableCell>
                                <TableCell>{req.requested_by}</TableCell>
                                <TableCell>{req.approved_by || 'N/A'}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
};

// ===================================================================
// MAIN PAGE COMPONENT
// ===================================================================
export default function ProjectReportsPage() {
    const { can, loading: authLoading } = useAuth();
    
    // Permission checks using Django codenames
    const canViewProjectReports = can('view_project_reports');
    const canViewProjectDetails = can('view_project_details');
    const canViewProjectTransactions = can('view_project_transactions');
    const canViewProjectRequisitions = can('view_project_requisitions');
    
    // Report data states
    const [projectDetails, setProjectDetails] = useState<ProjectDetailsReport | null>(null);
    const [projectTransactions, setProjectTransactions] = useState<ProjectTransaction[]>([]);
    const [budgetRequisitions, setBudgetRequisitions] = useState<RequisitionDetails[]>([]);

    // Filter data lists
    const [projects, setProjects] = useState<{ id: number; name: string }[]>([]);
    
    // UI states
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingFilters, setIsLoadingFilters] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Filter states
    const [activeTab, setActiveTab] = useState<string>(() => {
        // Set default tab based on permissions
        if (canViewProjectDetails) return 'details';
        if (canViewProjectTransactions) return 'transactions';
        if (canViewProjectRequisitions) return 'requisitions';
        return 'details';
    });
    const [selectedProjectId, setSelectedProjectId] = useState<string>('');

    // Handle authentication loading state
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
    if (!canViewProjectReports) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh]">
                <Building className="h-12 w-12 text-destructive mb-4" />
                <h1 className="text-xl font-bold">Access Denied</h1>
                <p className="text-muted-foreground">You do not have permission to view Project reports.</p>
                <Button variant="outline" className="mt-4" asChild>
                    <Link href="/Accounts/reports">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Reports
                    </Link>
                </Button>
            </div>
        );
    }

    // Fetch filter data (Projects)
    useEffect(() => {
        const fetchFilterData = async () => {
            setIsLoadingFilters(true);
            try {
                const projectsResult = await getAllProjectsForReport();

                if ('error' in projectsResult) {
                    throw new Error(projectsResult.details || projectsResult.error);
                }

                setProjects(projectsResult);

                if (projectsResult.length > 0) {
                    setSelectedProjectId(String(projectsResult[0].id));
                }
            } catch (err) {
                setError('Failed to load project list.');
                toast.error('Failed to load project list.');
            } finally {
                setIsLoadingFilters(false);
            }
        };
        fetchFilterData();
    }, []);

    // Main report generation function
    const handleGenerateReport = useCallback(async () => {
        if (!selectedProjectId) {
            toast.warning("Please select a project.");
            return;
        }

        setIsLoading(true);
        setError(null);
        
        const projectId = parseInt(selectedProjectId);
        
        try {
            const promises = [];

            // Only fetch data user has permission to view
            if (canViewProjectDetails) {
                promises.push(
                    getProjectDetails(projectId)
                        .then(result => ({ type: 'details' as const, result }))
                        .catch(error => ({ type: 'details' as const, result: { error: error.message } }))
                );
            }

            if (canViewProjectTransactions) {
                promises.push(
                    getProjectTransactions({ project_id: projectId })
                        .then(result => ({ type: 'transactions' as const, result }))
                        .catch(error => ({ type: 'transactions' as const, result: { error: error.message } }))
                );
            }

            const results = await Promise.all(promises);

            // Reset states
            setProjectDetails(null);
            setProjectTransactions([]);
            setBudgetRequisitions([]);

            // Process results
            results.forEach(({ type, result }) => {
                if (!('error' in result)) {
                    if (type === 'details') {
                        const detailsData = result as ProjectDetailsReport[];
                        setProjectDetails(detailsData.length > 0 ? detailsData[0] : null);
                        setBudgetRequisitions(detailsData.length > 0 ? detailsData[0].requisitions_details : []);
                    } else if (type === 'transactions') {
                        setProjectTransactions(result as ProjectTransaction[]);
                    }
                } else {
                    console.warn(`Error fetching ${type}:`, result.error);
                }
            });

        } catch (err) {
            setError(err instanceof Error ? err.message : "An unknown error occurred.");
        } finally {
            setIsLoading(false);
        }
    }, [selectedProjectId, canViewProjectDetails, canViewProjectTransactions]);
    
    // Auto-generate report on project change
    useEffect(() => {
        if (!isLoadingFilters && selectedProjectId) {
            handleGenerateReport();
        }
    }, [handleGenerateReport, isLoadingFilters, selectedProjectId]);
    
    if (isLoadingFilters) {
        return (
            <div className="container mx-auto py-6 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto" />
                <p>Loading project data...</p>
            </div>
        );
    }
    
    return (
        <div className="container mx-auto py-6 space-y-6">
            
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Project Management Reports</h1>
                    <p className="text-muted-foreground mt-2">
                        Financial summaries, transactions, and requisitions for projects.
                    </p>
                </div>
                <Button variant="outline" size="sm" asChild>
                    <Link href="/Accounts/reports">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Reports
                    </Link>
                </Button>
            </div>

            {/* Filter Bar */}
            <Card>
                <CardContent className="pt-6 flex items-end gap-4">
                    <div className="flex-1">
                        <label className="text-sm font-medium block mb-2">Project</label>
                        <Select 
                            value={selectedProjectId} 
                            onValueChange={setSelectedProjectId}
                            disabled={isLoading}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select a Project" />
                            </SelectTrigger>
                            <SelectContent>
                                {projects.map((project) => (
                                    <SelectItem key={project.id} value={String(project.id)}>
                                        {project.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <Button
                        onClick={handleGenerateReport}
                        disabled={isLoading || !selectedProjectId}
                        className="min-w-[150px]"
                    >
                        <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                        {isLoading ? 'Loading...' : 'Refresh'}
                    </Button>
                </CardContent>
            </Card>

            {/* Main Tabs - Only show tabs user has permission for */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid grid-cols-3 mb-4">
                    {canViewProjectDetails && (
                        <TabsTrigger value="details">Project Details</TabsTrigger>
                    )}
                    {canViewProjectTransactions && (
                        <TabsTrigger value="transactions">Transactions</TabsTrigger>
                    )}
                    {canViewProjectRequisitions && (
                        <TabsTrigger value="requisitions">Budget Requisitions</TabsTrigger>
                    )}
                </TabsList>

                {isLoading && (
                    <div className="text-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                        <p className="mt-2">Loading project reports...</p>
                    </div>
                )}
                
                {error && !isLoading && (
                    <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {!isLoading && !error && (
                    <>
                        {canViewProjectDetails && (
                            <TabsContent value="details">
                                {projectDetails ? <ProjectDetails report={projectDetails} /> : <Alert>No details found.</Alert>}
                            </TabsContent>
                        )}

                        {canViewProjectTransactions && (
                            <TabsContent value="transactions">
                                {projectTransactions.length > 0 ? <ProjectTransactions transactions={projectTransactions} /> : <Alert>No transactions found.</Alert>}
                            </TabsContent>
                        )}

                        {canViewProjectRequisitions && (
                            <TabsContent value="requisitions">
                                {budgetRequisitions.length > 0 ? <BudgetRequisitions requisitions={budgetRequisitions} /> : <Alert>No requisitions found.</Alert>}
                            </TabsContent>
                        )}
                    </>
                )}
            </Tabs>
        </div>
    );
}