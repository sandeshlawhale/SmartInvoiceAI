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
import { CustomerDialog } from "@/components/customers/customer-dialog";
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
import { Edit, Trash2 } from "lucide-react";
import type { Customer } from "@/types";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const { onOpenCustomerModal } = useModalStore();
  const { toast } = useToast();

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState<string | null>(null);

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const response = await fetch("/api/customers");
      if (response.ok) {
        const data = await response.json();
        setCustomers(data);
      }
    } catch (error) {
      console.error("Error fetching customers:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (id: string) => {
    setCustomerToDelete(id);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!customerToDelete) return;

    try {
      const response = await fetch(`/api/customers/${customerToDelete}`, {
        method: "DELETE",
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Customer deleted successfully",
        });
        fetchCustomers();
      } else {
        throw new Error("Failed to delete customer");
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete customer",
        variant: "destructive",
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setCustomerToDelete(null);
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
    <DashboardLayout actions={<PageAction label="Add Customer" onClick={() => onOpenCustomerModal()} />}>
      <PageIntro>Manage your customer database</PageIntro>
      <div>
        <ListCard
          title="Customer List"
          aside={`${customers.length} ${customers.length === 1 ? "customer" : "customers"}`}
        >
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>GSTIN</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.length > 0 ? (
                customers.map((customer) => (
                  <TableRow key={customer._id}>
                    <TableCell className="min-w-[160px] font-semibold">
                      {customer.name}
                    </TableCell>
                    <TableCell>{customer.email || "-"}</TableCell>
                    <TableCell>{customer.phone || "-"}</TableCell>
                    <TableCell>{customer.gstin || "-"}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-0.5">
                        <IconAction icon={Edit} label="Edit customer" onClick={() => onOpenCustomerModal(customer)} />
                        <IconAction
                          icon={Trash2}
                          label="Delete customer"
                          danger
                          onClick={() => handleDeleteClick(customer._id!)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <EmptyRow colSpan={5} title="No customers found">
                  Add a customer here, or while you create an invoice.
                </EmptyRow>
              )}
            </TableBody>
          </Table>
        </ListCard>

        <CustomerDialog onSuccess={fetchCustomers} />

        <ConfirmDialog
          open={isDeleteDialogOpen}
          onClose={() => setIsDeleteDialogOpen(false)}
          onConfirm={confirmDelete}
          title="Delete Customer"
          description="Are you sure you want to delete this customer? This action cannot be undone."
        />
      </div>
    </DashboardLayout>
  );
}

