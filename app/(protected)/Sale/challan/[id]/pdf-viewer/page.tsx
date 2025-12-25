// app/(protected)/Sale/challan/[id]/pdf-viewer/page.tsx
import { getHydratedChallanForPrint } from '../../actions/challanActions';
import { fetchCompanyLogoData } from '@/app/(protected)/PrintData/actions';
import PdfViewerClient from './pdf-viewer-client';
import type { Metadata } from 'next';

interface PageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const id = params.id;
  return {
    title: `PDF Preview: Challan #${id}`,
    description: `Print and download preview for delivery challan ${id}`,
  };
}

// Server Component
export default async function Page({ params }: PageProps) {
  const id = Number(params.id);

  try {
    // Fetch the fully hydrated challan and logo data on the server in parallel
    const [hydratedChallan, logoData] = await Promise.all([
      getHydratedChallanForPrint(id),
      fetchCompanyLogoData(),
    ]);

    // Pass the complete data objects to the client component
    return (
      <PdfViewerClient 
        challanData={hydratedChallan} 
        logoData={logoData}
      />
    );
  } catch (error) {
    console.error('Error loading challan data for PDF:', error);
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-red-500">Could not load challan data for printing.</p>
      </div>
    );
  }
}