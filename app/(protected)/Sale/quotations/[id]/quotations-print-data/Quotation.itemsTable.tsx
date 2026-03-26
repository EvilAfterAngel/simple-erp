"use client";

import React from "react";
// Assuming the CSS file is named Quotations.itemsTable.module.css
import styles from "./Quotations.itemsTable.module.css";
import { API_BASE_URL } from "@/config/defaults";
import { QuotationItem } from "../../types/quotationType";
import { formatCurrency } from '@/lib/utils/utils';
import { getAbsoluteImageUrl } from '@/lib/utils/image-utils';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Package2 } from "lucide-react";

const PlaceholderImage = ({ productName }: { productName: string }) => (
    <div className="w-32 h-32 bg-gray-200 rounded-lg flex items-center justify-center text-sm text-gray-500 mx-auto border-2">
        <Package2 className="h-8 w-8" />
    </div>
);

interface QuotationItemsTableProps {
  items: QuotationItem[];
  isLoading?: boolean;
}

const QuotationItemsTable: React.FC<QuotationItemsTableProps> = ({ items, isLoading }) => {
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  const totalPrice = items.reduce((sum, item) => {
    const price = parseFloat(item.total_price);
    return sum + (isNaN(price) ? 0 : price);
  }, 0);

  const TableRowSkeleton = ({ colSpan }: { colSpan: number }) => (
    <TableRow>
      {[...Array(colSpan)].map((_, i) => (
        <TableCell key={i}><Skeleton className="h-10 w-full" /></TableCell>
      ))}
    </TableRow>
  );

  // Number of columns for the skeleton and the footer colSpan calculation.
  // We've removed SKU, so the count decreases by 1.
  const numberOfColumns = 6; // Product, Specs, Image, Qty, Unit Price, Total Price

  if (isLoading) {
    return (
      <div className={styles.tableContainer}> {/* Add container for scrolling */}
        <table className={styles.itemsTable}>
          <TableHeader>
            <TableRow>
              {/* Adjusted column widths for headers */}
              <TableHead className="w-[180px] text-base">Product</TableHead> {/* Smaller Product header */}
              <TableHead className="w-[250px] text-base">Specifications</TableHead> {/* Specs width */}
              <TableHead className="text-center w-[100px] text-base">Image</TableHead> {/* Image width */}
              <TableHead className="text-center w-[80px] text-base">Qty</TableHead> {/* Qty width */}
              <TableHead className="w-[100px] text-base">Unit Price</TableHead> {/* Unit Price width */}
              <TableHead className="text-right w-[120px] text-base">Total Price</TableHead> {/* Total Price width */}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRowSkeleton colSpan={numberOfColumns} />
            <TableRowSkeleton colSpan={numberOfColumns} />
            <TableRowSkeleton colSpan={numberOfColumns} />
          </TableBody>
        </table>
      </div>
    );
  }

  return (
    <div className={styles.tableContainer}> {/* Add container for scrolling */}
      <table className={styles.itemsTable}>
        <TableHeader>
  <TableRow>
    <TableHead className="w-[180px] text-base">Product</TableHead>
    <TableHead className="w-[250px] text-base">Specifications</TableHead>
    <TableHead className="text-center w-[100px] text-base">Image</TableHead>
    <TableHead className="text-center w-[80px] text-base">Qty</TableHead>
    <TableHead className="w-[100px] text-base">Unit Price</TableHead>
    <TableHead className="text-right w-[120px] text-base">Total Price</TableHead>
  </TableRow>
</TableHeader>
        <TableBody>
          {items.map((item) => {
            const imageUrl = item.product.main_image_url
              ? item.product.main_image_url.startsWith("http")
                ? item.product.main_image_url
                : `${API_BASE_URL}${item.product.main_image_url}`
              : null;

            const specifications = (item.product.attributes || [])
              .filter((attr: any) => attr.is_specification)
              .sort((a, b) => a.display_order - b.display_order);
            const hasSpecifications = specifications.length > 0;

            return (
              <TableRow key={item.id}>
                {/* Item Details - Product Name & Description */}
                <TableCell className={`${styles.itemDetailsCell}`}>
                  <div className={`flex flex-col ${styles.productNameCell}`}>
                    <div className={`truncate font-medium ${styles.productNameCell}`}>{item.product.product_name || 'N/A'}</div>
                    {item.product.product_description && (
                      <div className={`text-xs text-muted-foreground mt-1 ${styles.productDescriptionCell} line-clamp-2`}>
                        {item.product.product_description}
                      </div>
                    )}
                  </div>
                </TableCell>

                {/* SKU removed */}

                {/* Attributes/Specifications */}
                <TableCell className={`${styles.attributesCell}`}>
                  {hasSpecifications ? (
                    <ul className={styles.attributesList}>
                      {specifications.map((spec: any) => (
                        <li key={spec.id}>
                          <span className="font-medium text-primary">{spec.title}:</span>
                          <span className={`ml-1 ${styles.attributeContent}`}>
                            {spec.content.length > 40 ? `${spec.content.substring(0, 40)}...` : spec.content}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className={styles.noAttributesText}>No specifications</span>
                  )}
                </TableCell>

                {/* Image */}
                <TableCell className={`${styles.imageCell}`}>
                  {imageUrl ? (
                    <Image
                      src={getAbsoluteImageUrl(imageUrl)}
                      alt={item.product.product_name || 'Product Image'}
                      width={80}
                      height={80}
                      className={styles.productImage}
                      onError={(e) => {
                        console.error('Image failed to load:', imageUrl);
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <PlaceholderImage productName={item.product.product_name || ''} />
                  )}
                </TableCell>

                {/* Quantity */}
                <TableCell className={`${styles.quantityCell}`}>
                  {item.quantity}
                </TableCell>

                {/* Unit Price */}
                <TableCell className={`${styles.unitPriceCell}`}>
                  {formatCurrency(parseFloat(item.unit_cost))}
                </TableCell>

                {/* Total Price */}
                <TableCell className={`${styles.totalPriceCell}`}>
                  {formatCurrency(parseFloat(item.total_price))}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
        <tfoot className={styles.tableFooter}>
          <tr>
            {/* "Total Price" Label spanning all columns except the last */}
            <td colSpan={numberOfColumns - 1} className={`${styles.textLeft} ${styles.footerLabel}`}>
              <strong>Total Price</strong>
            </td>
            {/* Total Price Value in the last column */}
            <td className={`${styles.textRight} ${styles.footerValue}`}>
              <strong>{formatCurrency(totalPrice)}</strong>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

export default QuotationItemsTable;