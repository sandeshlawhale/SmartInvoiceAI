"use client";

import { ProductFormDialog } from "@/components/products/product-form-dialog";
import { useModalStore } from "@/store/useModalStore";
import type { Product } from "@/types";

interface ProductDialogProps {
  products: Product[];
  /** Called after every product that was created or updated */
  onSuccess: () => void;
}

/** The product form, opened through the modal store. */
export function ProductDialog({ products, onSuccess }: ProductDialogProps) {
  const { isProductModalOpen, editingProduct, onCloseProductModal } = useModalStore();
  return (
    <ProductFormDialog
      open={isProductModalOpen}
      onClose={onCloseProductModal}
      product={editingProduct}
      products={products}
      onSaved={onSuccess}
      onExtraCreated={onSuccess}
    />
  );
}
