// app/(protected)/Sale/refund-receipts/refund-receipts/[id]/refund-pdf-viewer/page.tsx

import { fetchCompanyLogoData } from '@/app/(protected)/PrintData/actions';
import RefundPdfViewerClient from './refund-pdf-viewer-client';
import type { Metadata } from 'next';
import { getHydratedRefundReceiptForPrint } from '../../actions/refundreceiptsactions';


interface PageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const id = params.id;
  return {
    title: `PDF Preview: Refund Receipt #${id}`,
    description: `Print and download preview for refund receipt ${id}`,
  };
}

export default async function Page({ params }: PageProps) {
  const id = Number(params.id);

  try {
    // Fetch the fully hydrated refund receipt and logo data on the server
    const [hydratedRefundReceipt, logoData] = await Promise.all([
      getHydratedRefundReceiptForPrint(id),
      fetchCompanyLogoData(),
    ]);

    // Pass the complete data objects to the client component
    return (
      <RefundPdfViewerClient 
        receipt={hydratedRefundReceipt} 
        logoData={logoData} 
      />
    );
  } catch (error) {
    console.error('Error loading refund receipt for PDF:', error);
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-red-500">Could not load refund receipt data.</p>
      </div>
    );
  }
}