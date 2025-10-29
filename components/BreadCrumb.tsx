'use client'
import Link from 'next/link'
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator as Separator,
} from "@/components/ui/breadcrumb"
import { usePathname } from 'next/navigation';
import { Fragment, JSX } from 'react';

const BreadCrumb = (): JSX.Element | null => {
    const paths: string = usePathname();
    const pathNames: string[] = paths.split('/').filter((path: string) => path);

    // If we are on the home page, don't render the breadcrumb
    if (pathNames.length === 0) {
        return null;
    }

    return (
        <Breadcrumb>
            <BreadcrumbList>
                {/* The hardcoded "Home" link has been removed from here */}

                {pathNames.map((link, index) => {
                    const href: string = `/${pathNames.slice(0, index + 1).join('/')}`;
                    const linkName: string = link.charAt(0).toUpperCase() + link.slice(1);
                    const isLastPath: boolean = pathNames.length === index + 1;

                    return (
                        <Fragment key={index}>
                            {/* Add a separator before the item, but not for the first one */}
                            {index > 0 && <Separator />}
                            <BreadcrumbItem>
                                {!isLastPath ? (
                                    <BreadcrumbLink asChild>
                                        <Link href={href}>{linkName}</Link>
                                    </BreadcrumbLink>
                                ) : (
                                    <BreadcrumbPage>{linkName}</BreadcrumbPage>
                                )}
                            </BreadcrumbItem>
                        </Fragment>
                    );
                })}
            </BreadcrumbList>
        </Breadcrumb>
    );
}

export default BreadCrumb;