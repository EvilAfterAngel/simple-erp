// app/transactions/accountaudits/[id]/page.tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { notFound } from "next/navigation";
import { getAccountAudit } from "@/app/transactions/accountaudits/actions/accountauditsactions";
import { AccountAudit, AuditedObjectDetails } from "@/app/transactions/accountaudits/types/auditTypes";
import { formatCurrency, formatDate } from '@/lib/utils/utils';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, FileJson, Package } from "lucide-react";

// Helper for action badge colors (can be shared)
const getActionVariant = (action: AccountAudit['action']): "default" | "secondary" | "destructive" | "outline" => {
    // ... same as in the list component
    switch (action) {
      case 'created': return 'default';
      case 'updated': return 'secondary';
      case 'deleted': return 'destructive';
      case 'status_changed': return 'outline';
      default: return 'secondary';
    }
};

// Sub-component to render the details of the audited object
const AuditedObjectDisplay = ({ details, modelType }: { details: AuditedObjectDetails, modelType: string }) => {
  if (!details) {
    return <p className="text-muted-foreground">The audited object has been deleted or is no longer available.</p>;
  }

  // Simple key-value renderer
  const renderDetails = (obj: object) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm">
      {Object.entries(obj).map(([key, value]) => (
        <div key={key} className="flex flex-col">
          <span className="font-semibold capitalize">{key.replace(/_/g, ' ')}:</span>
          <span className="text-muted-foreground break-words">
            {value === null ? 'N/A' : typeof value === 'object' ? JSON.stringify(value) : String(value)}
          </span>
        </div>
      ))}
    </div>
  );
  
  // You can create more specific components for 'transaction', 'accounttransfer', etc. if needed
  // For now, a generic renderer is sufficient.
  return renderDetails(details);
}

export default async function AccountAuditDetailPage({ params }: { params: { id: string } }) {
  const auditId = Number(params.id);

  if (isNaN(auditId)) {
    return notFound();
  }

  try {
    const audit = await getAccountAudit(auditId);

    return (
      <div className="p-4 md:p-8 max-w-4xl mx-auto">
        <Button asChild variant="outline" size="sm" className="mb-4">
          <Link href="/transactions/accountaudits">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Audit Trail
          </Link>
        </Button>

        <header className="mb-6">
          <h1 className="text-3xl font-bold">Audit Record #{audit.id}</h1>
          <div className="flex items-center gap-4 mt-2 text-muted-foreground">
            <span>User: <span className="font-semibold text-foreground">{audit.user || 'System'}</span></span>
            <span>|</span>
            <span>Date: <span className="font-semibold text-foreground">{formatDate(audit.timestamp, true)}</span></span>
          </div>
        </header>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileJson className="h-5 w-5" />
                <span>Change Details</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center mb-4">
                <span className="font-semibold mr-2">Action:</span>
                <Badge variant={getActionVariant(audit.action)} className="text-base capitalize">
                  {audit.action.replace(/_/g, ' ')}
                </Badge>
              </div>
              <h4 className="font-semibold mb-2">Changes Logged:</h4>
              {audit.changes ? (
                <pre className="bg-muted p-4 rounded-md text-sm overflow-x-auto">
                  {JSON.stringify(audit.changes, null, 2)}
                </pre>
              ) : (
                <p className="text-muted-foreground text-sm">No specific changes were logged for this action.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                <span>Audited Object Details</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <AuditedObjectDisplay details={audit.content_object_details} modelType={audit.content_type_model} />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  } catch (error) {
    console.error("Failed to fetch audit details:", error);
    return (
      <div className="p-8 text-center text-red-600">
        <h2 className="text-xl font-bold">Could not load audit record.</h2>
        <p>The record may not exist or there was a server error.</p>
      </div>
    )
  }
}