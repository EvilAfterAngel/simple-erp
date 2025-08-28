// app/transactions/account-transfers/page.tsx

import { getBranches } from '@/app/pos/branch/actions/Branchactions';
import { getUser } from '@/lib/auth'; // You need a function to get the current user
import { AccountTransferForm } from './account-transfer-form';
import BreadCrumb from '@/components/BreadCrumb';

// Define the breadcrumb items
const breadcrumbItems = [{ title: "Account Transfers", link: "/transactions/account-transfers" }];

export default async function AccountTransferPage() {
  // Fetch both branches and the current user's data in parallel
  const [branchData, userData] = await Promise.all([
    getBranches(),
    getUser() // Assuming you have a function like this
  ]);

  const branches = branchData?.results || [];

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <BreadCrumb items={breadcrumbItems}/>
      <div className="max-w-4xl mx-auto">
        {/* Pass the actual fetched data to the component */}
        <AccountTransferForm branches={branches} userData={userData} />
      </div>
    </div>
  );
}