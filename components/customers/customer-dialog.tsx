"use client";

import { useEffect, useState } from "react";
import { useModalStore } from "@/store/useModalStore";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AddressFields } from "@/components/forms/address-fields";
import { GstinDetails, GstinField } from "@/components/forms/gstin-field";
import { TextField } from "@/components/forms/text-field";
import { useToast } from "@/hooks/use-toast";
import { Customer } from "@/types";
import { formatPhoneNumber } from "@/lib/utils";

interface CustomerDialogProps {
    onSuccess?: (customer: Customer) => void;
    initialName?: string;
}

export function CustomerDialog({ onSuccess, initialName }: CustomerDialogProps) {
    const {
        isCustomerModalOpen,
        editingCustomer,
        onCloseCustomerModal,
    } = useModalStore();
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        address: "",
        city: "",
        state: "",
        pincode: "",
        gstin: "",
        shippingAddress: "",
    });

    useEffect(() => {
        if (editingCustomer) {
            setFormData({
                name: editingCustomer.name,
                email: editingCustomer.email || "",
                phone: editingCustomer.phone || "",
                address: editingCustomer.address || "",
                city: editingCustomer.city || "",
                state: editingCustomer.state || "",
                pincode: editingCustomer.pincode || "",
                gstin: editingCustomer.gstin || "",
                shippingAddress: editingCustomer.shippingAddress || "",
            });
        } else {
            setFormData({
                name: initialName || "",
                email: "",
                phone: "",
                address: "",
                city: "",
                state: "",
                pincode: "",
                gstin: "",
                shippingAddress: "",
            });
        }
    }, [editingCustomer, isCustomerModalOpen, initialName]);

    /** Fills in details from the GSTIN. Typed values are kept unless replace is set. */
    const applyGstDetails = (details: GstinDetails, replace: boolean) => {
        setFormData((prev) => ({
            ...prev,
            name: ((replace || !prev.name) && details.name) || prev.name,
            address: ((replace || !prev.address) && details.address) || prev.address,
            city: ((replace || !prev.city) && details.city) || prev.city,
            state: ((replace || !prev.state) && details.state) || prev.state,
            pincode: ((replace || !prev.pincode) && details.pincode) || prev.pincode,
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name) {
            toast({
                title: "Error",
                description: "Name is required",
                variant: "destructive",
            });
            return;
        }

        setLoading(true);
        try {
            const url = editingCustomer
                ? `/api/customers/${editingCustomer._id}`
                : "/api/customers";
            const method = editingCustomer ? "PUT" : "POST";

            const dataToSave = {
                ...formData,
                phone: formatPhoneNumber(formData.phone),
            };

            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(dataToSave),
            });

            if (response.ok) {
                const savedCustomer = await response.json();
                toast({
                    title: "Success",
                    description: editingCustomer
                        ? "Customer updated successfully"
                        : "Customer created successfully",
                });
                onCloseCustomerModal();
                if (onSuccess) {
                    onSuccess(savedCustomer);
                }
            } else {
                throw new Error("Failed to save customer");
            }
        } catch {
            toast({
                title: "Error",
                description: "Failed to save customer",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isCustomerModalOpen} onOpenChange={(open) => !open && onCloseCustomerModal()}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {editingCustomer ? "Edit Customer" : "Add New Customer"}
                    </DialogTitle>
                    <DialogDescription>
                        {editingCustomer
                            ? "Update customer details"
                            : "Enter the details of the new customer."}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <GstinField
                        value={formData.gstin}
                        onChange={(gstin) => setFormData((prev) => ({ ...prev, gstin }))}
                        onDetails={applyGstDetails}
                    />
                    <TextField
                        label="Name"
                        required
                        value={formData.name}
                        onChange={(name) => setFormData({ ...formData, name })}
                        placeholder="Person or business name"
                    />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <TextField
                            label="Email"
                            type="email"
                            value={formData.email}
                            onChange={(email) => setFormData({ ...formData, email })}
                            hint="Invoices are sent here"
                        />
                        <TextField
                            label="Phone"
                            type="tel"
                            value={formData.phone}
                            onChange={(phone) => setFormData({ ...formData, phone })}
                            placeholder="Enter 10-digit number"
                        />
                    </div>
                    <AddressFields
                        value={formData}
                        onChange={(changes) => setFormData((prev) => ({ ...prev, ...changes }))}
                    />
                    <div className="space-y-2">
                        <Label htmlFor="shipping-address">Delivery address (only if different)</Label>
                        <Textarea
                            id="shipping-address"
                            rows={2}
                            value={formData.shippingAddress}
                            onChange={(e) =>
                                setFormData({ ...formData, shippingAddress: e.target.value })
                            }
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" type="button" onClick={onCloseCustomerModal}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? "Saving..." : (editingCustomer ? "Update" : "Create") + " Customer"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
