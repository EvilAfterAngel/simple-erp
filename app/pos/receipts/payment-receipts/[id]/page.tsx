// app\pos\receipts\payment-receipts\[id]\page.tsx

import type { Metadata } from 'next';
import ReceiptDetailPage from './payment-receipts-details';

interface PageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const id = params.id;
  return {
    title: `PaymentReceipt #${id} Detail`,
    description: `Details for paymentreceipt number ${id}`,
  };
}


// The Page component itself is a Server Component by default.
export default function Page({ params }: PageProps) {
  const { id } = params;

  const receiptId = parseInt(id, 10); // Use receiptId

  if (isNaN(receiptId)) {
    return <div>Invalid Payment Receipt ID</div>;
  }

  return <ReceiptDetailPage params={{id: id}} />; //pass receiptId not invoiceId
}