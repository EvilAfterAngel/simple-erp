
import type { Metadata } from 'next';
import Home from "./(public)/home/page";
import { PublicNav } from '@/components/PublicNav';



export const metadata: Metadata = {
  title: 'Home',
  description: 'Wellcome to LAINAKEA ERP',
};


export default function Page() {
  return (
    <div className="flex flex-col min-h-screen w-full">
      <main className="flex-1 w-full flex flex-col items-center">
        <PublicNav />
        <Home />
      </main>
    </div>
  );
}