import { notFound } from "next/navigation";
import { getAccountAudit } from "@/app/(protected)/Accounts/accountaudits/actions/accountauditsactions";
import { AccountAudit, AuditedObjectDetails } from "@/app/(protected)/Accounts/accountaudits/types/auditTypes";
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, FileJson, Package} from "lucide-react";

const getActionVariant = (action: AccountAudit['action']): "default" | "secondary" | "destructive" | "outline" => {
    switch (action) {
      case 'created': return 'default';
      case 'updated': return 'secondary';
      case 'deleted': return 'destructive';
      case 'status_changed': return 'outline';
      default: return 'secondary';
    }
};

const AuditedObjectDisplay = ({ details, modelType }: { details: AuditedObjectDetails, modelType: string }) => {
  if (!details) {
    return <p className="text-muted-foreground">The audited object has been deleted or is no longer available.</p>;
  }

  // Simple key-value renderer
  const renderDetails = (obj: object) => (
    <div className="border rounded-lg overflow-hidden">
      <table className="w-full">
        <tbody>
          {Object.entries(obj).map(([key, value]) => (
            <tr key={key} className="border-b last:border-b-0 hover:bg-muted/50">
              <td className="font-semibold capitalize text-sm text-muted-foreground p-3 w-1/3 align-top">
                {key.replace(/_/g, ' ')}
              </td>
              <td className="p-3 break-words">
                {value === null ? 'N/A' : typeof value === 'object' ? JSON.stringify(value) : String(value)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  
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
      <div className="p-4 md:p-6 max-w-4xl mx-auto">
        <Button asChild variant="outline" size="sm" className="mb-6">
          <Link href="/Accounts/accountaudits">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Audit Trail
          </Link>
        </Button>

        <div className="space-y-3">
          {/* Header Section */}
          <div className="border rounded-lg overflow-hidden">
            <div className="bg-muted p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold">Audit Record #{audit.id}</h1>
                  <p className="text-muted-foreground mt-1">
                    Detailed view of this account audit entry
                  </p>
                </div>
                  <div className={`text-base capitalize py-2 px-4 ${getActionVariant(audit.action)}`}>
                    {audit.action.replace(/_/g, ' ')}
                  </div>
              </div>
            </div>
            
          </div>
          {/* Object Details Section */}
          <div className="border rounded-lg overflow-hidden">
            <div className="bg-muted p-4 flex items-center gap-2">
              <Package className="h-5 w-5" />
              <h2 className="text-lg font-semibold">Audited Object Details</h2>
            </div>
            <div className="p-4">
              <AuditedObjectDisplay details={audit.content_object_details} modelType={audit.content_type_model} />
            </div>
          </div>
          {/* Changes Section */}
          <div className="border rounded-lg overflow-hidden">
            <div className="bg-muted p-4 flex items-center gap-2">
              <FileJson className="h-5 w-5" />
              <h2 className="text-smg font-semibold">Change Details</h2>
            </div>
            <div className="p-4">
              <h3 className="font-semibold mb-3 text-muted-foreground">Changes Logged:</h3>
              {audit.changes ? (
                <pre className="bg-muted p-4 rounded text-sm overflow-x-auto max-h-96">
                  {JSON.stringify(audit.changes, null, 2)}
                </pre>
              ) : (
                <div className="bg-muted/50 p-6 rounded text-center">
                  <p className="text-muted-foreground">No specific changes were logged for this action.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  } catch (error) {
    console.error("Failed to fetch audit details:", error);
    return (
      <div className="p-8 text-center">
        <div className="max-w-md mx-auto border rounded-lg p-8">
          <div className="text-red-500 mx-auto h-12 w-12 rounded-full bg-red-100 flex items-center justify-center mb-4">
            <FileJson className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold mb-2">Could not load audit record</h2>
          <p className="text-muted-foreground mb-4">
            The record may not exist or there was a server error.
          </p>
          <Button asChild>
            <Link href="/Accounts/accountaudits">Back to Audit Trail</Link>
          </Button>
        </div>
      </div>
    )
  }
}