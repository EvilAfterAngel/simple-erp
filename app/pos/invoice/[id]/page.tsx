// app/pos/invoice/[id]/page.tsx

import InvoiceUpdatePage from '@/app/pos/invoice/InvoiceUpdatePage';
import type { Metadata } from 'next';

interface PageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const id = params.id;
  return {
    title: `Invoice #${id} Detail`,
    description: `Details for invoice number ${id}`,
  };
}


// The Page component itself is a Server Component by default.
export default function Page({ params }: PageProps) {
  const { id } = params;

  const invoiceId = parseInt(id, 10);

  if (isNaN(invoiceId)) {
    return <div>Invalid Invoice ID</div>;
  }

  return <InvoiceUpdatePage invoiceId={invoiceId} />;
}