// app/(protected)/Accounts/transactions/[id]/page.tsx
"use client";

import { useParams } from "next/navigation";
import TransactionDetailPage from "../pages/TransactionDetailPage";

export default function Page() {
    const params = useParams();
    const id = params.id as string;

    return <TransactionDetailPage id={id} />;
}