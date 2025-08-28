'use client'
import Link from 'next/link'
import { Breadcrumb,BreadcrumbItem,BreadcrumbLink,BreadcrumbList,BreadcrumbPage,BreadcrumbSeparator as Separator,} from "@/components/ui/breadcrumb"
import { usePathname } from 'next/navigation';
import { Fragment, JSX } from 'react';

const BreadCrumb = (): JSX.Element => {
    const paths: string = usePathname();
    const pathNames: string[] = paths.split('/').filter((path: string) => path);

    return (
        <Breadcrumb>
            <BreadcrumbList>
                <BreadcrumbItem>
                    <BreadcrumbLink asChild>
                        <Link href="/">Home</Link>
                    </BreadcrumbLink>
                </BreadcrumbItem>

                {pathNames.map((link, index) => {
                    const href: string = `/${pathNames.slice(0, index + 1).join('/')}`;
                    const linkName: string = link.charAt(0).toUpperCase() + link.slice(1);
                    const isLastPath: boolean = pathNames.length === index + 1;

                    return (
                        <Fragment key={index}>
                            <Separator />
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
