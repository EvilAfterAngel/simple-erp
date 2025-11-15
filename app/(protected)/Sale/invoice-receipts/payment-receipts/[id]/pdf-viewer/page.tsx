// app/(protected)/Sale/invoice-receipts/payment-receipts/[id]/pdf-viewer/page.tsx

import { fetchLogoData } from '@/app/(protected)/PrintData/actions';
import PdfViewerClient from './pdf-viewer-client';
import type { Metadata } from 'next';
// CHANGED: Import the hydration action
import { getHydratedPaymentReceiptForPrint } from '../../actions/paymentreceiptsactions';

interface PageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const id = params.id;
  return {
    title: `PDF Preview: Receipt #${id}`,
    description: `Print and download preview for payment receipt ${id}`,
  };
}

// Server Component
export default async function Page({ params }: PageProps) {
  const id = Number(params.id);

  // CHANGED: Fetch the fully hydrated receipt and logo data on the server
  const [hydratedReceipt, logoData] = await Promise.all([
    getHydratedPaymentReceiptForPrint(id),
    fetchLogoData(),
  ]);

  // CHANGED: Pass the complete data objects to the client component
  return (
    <PdfViewerClient 
      receipt={hydratedReceipt} 
      logoData={logoData} 
    />
  );
}