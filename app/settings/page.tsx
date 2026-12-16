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
import { Button } from "@/components/ui/button";
import { CurrencySelect } from "@/components/forms/currency-select";
import { CURRENCY_LABELS, toCurrency, type Currency } from "@/lib/currency";
import { SellerDialog } from "@/components/sellers/seller-dialog";
import { useModalStore } from "@/store/useModalStore";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Check, Edit, Trash2 } from "lucide-react";
import type { Seller } from "@/types";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const { onOpenSellerModal } = useModalStore();
  const [idToDelete, setIdToDelete] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchSellers();
  }, []);

  const fetchSellers = async () => {
    try {
      const response = await fetch("/api/sellers");
      if (response.ok) {
        const data = await response.json();
        setSellers(data);
      }
    } catch (error) {
      console.error("Error fetching sellers:", error);
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    const id = idToDelete;
    setIdToDelete(null);
    if (!id) return;

    try {
      const response = await fetch(`/api/sellers/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Seller deleted successfully",
        });
        fetchSellers();
      } else {
        throw new Error("Failed to delete seller");
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete seller",
        variant: "destructive",
      });
    }
  };

  const handleSetDefault = async (seller: Seller) => {

    try {
      const response = await fetch(`/api/sellers/${seller._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...seller, isDefault: true }),
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Default profile updated",
        });
        fetchSellers();
      } else {
        throw new Error("Failed to update default profile");
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to update default profile",
        variant: "destructive",
      });
    }
  };

  const handleCurrency = async (seller: Seller, currency: Currency) => {
    try {
      const response = await fetch(`/api/sellers/${seller._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...seller, currency }),
      });
      if (!response.ok) throw new Error("Failed to update currency");
      toast({
        title: "Success",
        description: `New invoices from ${seller.businessName} start in ${CURRENCY_LABELS[currency]}`,
      });
      fetchSellers();
    } catch {
      toast({ title: "Error", description: "Failed to update the currency", variant: "destructive" });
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
    <DashboardLayout actions={<PageAction label="Add Profile" onClick={() => onOpenSellerModal()} />}>
      <PageIntro>Manage your seller profiles</PageIntro>
      <div>
        <ListCard
          title="Profiles"
          aside={`${sellers.length} ${sellers.length === 1 ? "profile" : "profiles"}`}
        >
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Business Name</TableHead>
                <TableHead>GSTIN</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Currency</TableHead>
                <TableHead>Default</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sellers.length > 0 ? (
                sellers.map((seller) => (
                  <TableRow key={seller._id}>
                    <TableCell className="min-w-[160px] font-semibold">
                      {seller.businessName}
                    </TableCell>
                    <TableCell>{seller.gstin || "-"}</TableCell>
                    <TableCell>{seller.phone || "-"}</TableCell>
                    <TableCell>{seller.email || "-"}</TableCell>
                    <TableCell>
                      <CurrencySelect
                        label={`Currency of ${seller.businessName}`}
                        value={toCurrency(seller.currency)}
                        onChange={(currency) => handleCurrency(seller, currency)}
                        className="w-[168px]"
                      />
                    </TableCell>
                    <TableCell>
                      {seller.isDefault ? (
                        <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-info-bg px-2.5 text-xs font-medium text-info">
                          <Check className="h-3.5 w-3.5" />
                          Default
                        </span>
                      ) : (
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                            >
                              Set Default
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-60">
                            <div className="grid gap-4">
                              <div className="space-y-2">
                                <h4 className="font-medium leading-none">Confirm Action</h4>
                                <p className="text-sm text-muted-foreground">
                                  Set {seller.businessName} as your default profile?
                                </p>
                              </div>
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => handleSetDefault(seller)}
                                >
                                  Confirm
                                </Button>
                              </div>
                            </div>
                          </PopoverContent>
                        </Popover>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-0.5">
                        <IconAction icon={Edit} label="Edit seller" onClick={() => onOpenSellerModal(seller)} />
                        <IconAction
                          icon={Trash2}
                          label="Delete seller"
                          danger
                          onClick={() => setIdToDelete(seller._id!)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <EmptyRow colSpan={7} title="No profiles found">
                  Create your first profile.
                </EmptyRow>
              )}
            </TableBody>
          </Table>
        </ListCard>

        <SellerDialog onSuccess={fetchSellers} />

        <ConfirmDialog
          open={idToDelete !== null}
          onClose={() => setIdToDelete(null)}
          onConfirm={confirmDelete}
          title="Delete Seller"
          description="Are you sure you want to delete this seller? This action cannot be undone."
        />
      </div>
    </DashboardLayout>
  );
}

