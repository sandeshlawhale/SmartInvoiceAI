"use client";

import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import {
  EmptyRow,
  ListCard,
  ListSkeleton,
  PageAction,
  PageIntro,
} from "@/components/layout/list-page";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { IconAction } from "@/components/ui/icon-action";
import { ProductDialog } from "@/components/products/product-dialog";
import { useModalStore } from "@/store/useModalStore";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPrice } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Edit, Trash2 } from "lucide-react";
import { cleanIncludes, formatDuration, parseDuration } from "@/lib/service-period";
import type { Product } from "@/types";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { onOpenProductModal } = useModalStore();
  const [idToDelete, setIdToDelete] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await fetch("/api/products");
      if (response.ok) {
        const data = await response.json();
        setProducts(data);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    const id = idToDelete;
    setIdToDelete(null);
    if (!id) return;

    try {
      const response = await fetch(`/api/products/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Product deleted successfully",
        });
        fetchProducts();
      } else {
        throw new Error("Failed to delete product");
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete product",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <ListSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout actions={<PageAction label="Add Product" onClick={() => onOpenProductModal()} />}>
      <PageIntro>Manage your product catalog</PageIntro>
      <div>
        <ListCard
          title="Product List"
          aside={`${products.length} ${products.length === 1 ? "product or service" : "products and services"}`}
        >
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">GST %</TableHead>
                <TableHead>HSN/SAC</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.length > 0 ? (
                products.map((product) => (
                  <TableRow key={product._id}>
                    <TableCell className="min-w-[160px] font-semibold">
                      {product.name}
                      {product.description && (
                        <p className="text-xs font-normal text-muted-foreground">
                          {product.description}
                        </p>
                      )}
                      {product.includes && product.includes.length > 0 && (
                        <p className="text-xs font-normal text-muted-foreground">
                          Includes{" "}
                          {cleanIncludes(product.includes)
                            .map(({ name, duration }) =>
                              duration && !parseDuration(name)
                                ? `${name} (${formatDuration(duration)})`
                                : name
                            )
                            .join(", ")}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      {product.type === "service" ? "Service" : "Product"}
                      {product.duration && (
                        <p className="whitespace-nowrap text-xs text-muted-foreground">
                          {formatDuration(product.duration)}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">
                      {formatPrice(product.price, product.currency)}
                      {product.unit && (
                        <span className="text-muted-foreground"> / {product.unit}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{product.gst}%</TableCell>
                    <TableCell>{product.hsnCode || "-"}</TableCell>
                    <TableCell>{product.category || "-"}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-0.5">
                        <IconAction icon={Edit} label="Edit product" onClick={() => onOpenProductModal(product)} />
                        <IconAction
                          icon={Trash2}
                          label="Delete product"
                          danger
                          onClick={() => setIdToDelete(product._id!)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <EmptyRow colSpan={7} title="No products found">
                  Add a product or service once, then pick it on any invoice.
                </EmptyRow>
              )}
            </TableBody>
          </Table>
        </ListCard>

        <ProductDialog products={products} onSuccess={fetchProducts} />

        <ConfirmDialog
          open={idToDelete !== null}
          onClose={() => setIdToDelete(null)}
          onConfirm={confirmDelete}
          title="Delete Product"
          description="Are you sure you want to delete this product? This action cannot be undone."
        />
      </div>
    </DashboardLayout>
  );
}

