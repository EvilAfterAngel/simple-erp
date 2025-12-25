import type { Metadata } from 'next';
import CashInHandClient from './CashInHandClient';

export const metadata: Metadata = {
  title: 'Cash In Hand',
  description: 'Daily Cash In Hand Report',
};

export default function Page() {
  return <CashInHandClient />;
}