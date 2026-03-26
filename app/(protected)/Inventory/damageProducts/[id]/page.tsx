// app\(protected)\Inventory\damageProducts\[id]\page.tsx
import { Metadata } from 'next';
import DamagedProductDetail from '../DamagedProductDetail';

interface PageProps {
    params: {
        id: string;
    };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    return {
        title: `Damaged Product #${params.id}`,
        description: 'View damaged product details',
    };
}

export default function DamagedProductDetailPage({ params }: PageProps) {
    const id = parseInt(params.id);
    
    if (isNaN(id)) {
        return <div>Invalid product ID</div>;
    }

    return <DamagedProductDetail id={id} />;
}