// app/(protected)/Sale/invoice/[id]/invoice-pdf-viewer/page.tsx
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { getHydratedInvoiceForPrint } from '../../actions/invoiceactions';
import { fetchCompanyLogoData } from '@/app/(protected)/PrintData/actions'; // Changed import
import InvoicePdfViewerClient from './invoice-pdf-viewer-client';

interface InvoicePdfViewerPageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: InvoicePdfViewerPageProps): Promise<Metadata> {
  const invoiceId = parseInt(params.id);
  if (isNaN(invoiceId)) {
    return {
      title: 'Invoice Not Found',
    };
  }

  try {
    const invoice = await getHydratedInvoiceForPrint(invoiceId);
    return {
      title: `Invoice #${invoice.invoice_number} PDF`,
      description: `PDF preview for Invoice #${invoice.invoice_number}`,
    };
  } catch (error) {
    console.error(`Failed to fetch invoice for metadata for ID ${invoiceId}:`, error);
    return {
      title: 'Invoice PDF',
      description: 'Invoice PDF preview',
    };
  }
}

export default async function InvoicePdfViewerPage({ params }: InvoicePdfViewerPageProps) {
  const invoiceId = parseInt(params.id);

  if (isNaN(invoiceId)) {
    notFound();
  }

  const [invoice, logoData] = await Promise.all([
    getHydratedInvoiceForPrint(invoiceId),
    fetchCompanyLogoData(), // Changed function call
  ]);

  if (!invoice) {
    notFound();
  }

  return <InvoicePdfViewerClient invoice={invoice} logoData={logoData} />;
}