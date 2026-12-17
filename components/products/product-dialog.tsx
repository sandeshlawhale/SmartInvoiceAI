"use client";

import { useCallback, useEffect, useState } from "react";
import { ProductFormDialog } from "@/components/products/product-form-dialog";
import { useModalStore } from "@/store/useModalStore";
import type { Product } from "@/types";

interface ProductDialogProps {
  /** Called after every product that was created or updated */
  onSuccess: () => void;
}

/** The product form, opened through the modal store. */
export function ProductDialog({ onSuccess }: ProductDialogProps) {
  const { isProductModalOpen, editingProduct, onCloseProductModal } = useModalStore();
  // The page only has some of the products; the form suggests from all of them
  const [products, setProducts] = useState<Product[]>();

  const loadProducts = useCallback(async () => {
    try {
      const response = await fetch("/api/products");
      if (!response.ok) throw new Error("Failed to load products");
      setProducts(await response.json());
    } catch (error) {
      console.error("Error fetching products:", error);
      // The form works without suggestions
      setProducts((current) => current ?? []);
    }
  }, []);

  useEffect(() => {
    if (isProductModalOpen) loadProducts();
  }, [isProductModalOpen, loadProducts]);

  const handleExtraCreated = () => {
    loadProducts();
    onSuccess();
  };

  return (
    <ProductFormDialog
      open={isProductModalOpen && products !== undefined}
      onClose={onCloseProductModal}
      product={editingProduct}
      products={products ?? []}
      onSaved={onSuccess}
      onExtraCreated={handleExtraCreated}
    />
  );
}
