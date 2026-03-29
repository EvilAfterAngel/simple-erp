// app/(protected)/Inventory/purchaseorder/[id]/po-pdf-viewer/page.tsx
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { getHydratedPurchaseOrderForPrint } from '../../actions/POactions';
import { fetchCompanyLogoData } from '@/app/(protected)/PrintData/actions';
import PurchaseOrderPdfViewerClient from './po-pdf-viewer-client';

interface PurchaseOrderPdfViewerPageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: PurchaseOrderPdfViewerPageProps): Promise<Metadata> {
  const poId = parseInt(params.id);
  if (isNaN(poId)) {
    return {
      title: 'Purchase Order Not Found',
    };
  }

  try {
    const purchaseOrder = await getHydratedPurchaseOrderForPrint(poId);
    return {
      title: `PO #${purchaseOrder.order_number} Detail`,
      description: `PDF preview for Purchase Order #${purchaseOrder.order_number}`,
    };
  } catch (error) {
    console.error(`Failed to fetch purchase order for metadata for ID ${poId}:`, error);
    return {
      title: 'Purchase Order PDF',
      description: 'Purchase Order PDF preview',
    };
  }
}

export default async function PurchaseOrderPdfViewerPage({ params }: PurchaseOrderPdfViewerPageProps) {
  const poId = parseInt(params.id);

  if (isNaN(poId)) {
    notFound();
  }

  const [purchaseOrder, logoData] = await Promise.all([
    getHydratedPurchaseOrderForPrint(poId),
    fetchCompanyLogoData(),
  ]);

  if (!purchaseOrder) {
    notFound();
  }

  return <PurchaseOrderPdfViewerClient purchaseOrder={purchaseOrder} logoData={logoData} />;
}
