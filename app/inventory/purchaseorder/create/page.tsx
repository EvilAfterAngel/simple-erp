// app/pos/invoice/create/page.tsx
import type { Metadata } from 'next';
import POCreatePage from './POCreatePage';

export const metadata: Metadata = {
  title: 'Create Purchase Order',
  description: 'Create a new purchase order for your inventory',
};

export default function CreatePurchaseOrder() {
  return <POCreatePage />;
}