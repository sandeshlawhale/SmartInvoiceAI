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
import { CurrencySelect } from "@/components/forms/currency-select";
import { DEFAULT_CURRENCY, toCurrency } from "@/lib/currency";
import {
    DEFAULT_INVOICE_PREFIX,
    INVOICE_PREFIX_ERROR,
    INVOICE_PREFIX_PATTERN,
    financialYear,
    prefixFromName,
} from "@/lib/invoice-prefix";
import { AddressFields } from "@/components/forms/address-fields";
import { GstinDetails, GstinField } from "@/components/forms/gstin-field";
import { TextField } from "@/components/forms/text-field";
import { useToast } from "@/hooks/use-toast";
import { Seller } from "@/types";
import { formatPhoneNumber } from "@/lib/utils";

interface SellerDialogProps {
    onSuccess?: (seller: Seller) => void;
    initialName?: string;
}

export function SellerDialog({ onSuccess, initialName }: SellerDialogProps) {
    const {
        isSellerModalOpen,
        editingSeller,
        onCloseSellerModal,
    } = useModalStore();
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    // A new business's prefix follows its name until it's typed in
    const [prefixEdited, setPrefixEdited] = useState(false);

    const [formData, setFormData] = useState({
        businessName: "",
        address: "",
        city: "",
        state: "",
        pincode: "",
        gstin: "",
        pan: "",
        phone: "",
        email: "",
        accountHolder: "",
        bankName: "",
        accountNumber: "",
        ifscCode: "",
        upiId: "",
        currency: DEFAULT_CURRENCY,
        isDefault: false,
        customField: "",
        invoicePrefix: "",
    });

    useEffect(() => {
        if (editingSeller) {
            setFormData({
                businessName: editingSeller.businessName || "",
                address: editingSeller.address || "",
                city: editingSeller.city || "",
                state: editingSeller.state || "",
                pincode: editingSeller.pincode || "",
                gstin: editingSeller.gstin || "",
                pan: editingSeller.pan || "",
                phone: editingSeller.phone || "",
                email: editingSeller.email || "",
                accountHolder: editingSeller.accountHolder || "",
                bankName: editingSeller.bankName || "",
                accountNumber: editingSeller.accountNumber || "",
                ifscCode: editingSeller.ifscCode || "",
                upiId: editingSeller.upiId || "",
                currency: toCurrency(editingSeller.currency),
                isDefault: editingSeller.isDefault || false,
                customField: editingSeller.customField || "",
                // Older businesses have none: they number with INV, as before
                invoicePrefix: editingSeller.invoicePrefix || DEFAULT_INVOICE_PREFIX,
            });
            setPrefixEdited(true);
        } else {
            setFormData({
                businessName: initialName || "",
                address: "",
                city: "",
                state: "",
                pincode: "",
                gstin: "",
                pan: "",
                phone: "",
                email: "",
                accountHolder: "",
                bankName: "",
                accountNumber: "",
                ifscCode: "",
                upiId: "",
                currency: DEFAULT_CURRENCY,
                isDefault: false,
                customField: "",
                invoicePrefix: prefixFromName(initialName),
            });
            setPrefixEdited(false);
        }
    }, [editingSeller, isSellerModalOpen, initialName]);

    /** Fills in details from the GSTIN. Typed values are kept unless replace is set. */
    const applyGstDetails = (details: GstinDetails, replace: boolean) => {
        setFormData((prev) => ({
            ...prev,
            businessName: ((replace || !prev.businessName) && details.name) || prev.businessName,
            ...(!prefixEdited && details.name && (replace || !prev.businessName)
                ? { invoicePrefix: prefixFromName(details.name) }
                : {}),
            address: ((replace || !prev.address) && details.address) || prev.address,
            city: ((replace || !prev.city) && details.city) || prev.city,
            state: ((replace || !prev.state) && details.state) || prev.state,
            pincode: ((replace || !prev.pincode) && details.pincode) || prev.pincode,
            pan: details.pan, // always part of the GSTIN
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.businessName) {
            toast({
                title: "Error",
                description: "Business name is required",
                variant: "destructive",
            });
            return;
        }

        if (formData.invoicePrefix && !INVOICE_PREFIX_PATTERN.test(formData.invoicePrefix)) {
            toast({ title: "Error", description: INVOICE_PREFIX_ERROR, variant: "destructive" });
            return;
        }

        setLoading(true);
        try {
            const url = editingSeller
                ? `/api/sellers/${editingSeller._id}`
                : "/api/sellers";
            const method = editingSeller ? "PUT" : "POST";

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
                const savedSeller = await response.json();
                toast({
                    title: "Success",
                    description: editingSeller
                        ? "Seller updated successfully"
                        : "Seller created successfully",
                });
                onCloseSellerModal();
                if (onSuccess) {
                    onSuccess(savedSeller);
                }
            } else {
                throw new Error("Failed to save seller");
            }
        } catch {
            toast({
                title: "Error",
                description: "Failed to save seller",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isSellerModalOpen} onOpenChange={(open) => !open && onCloseSellerModal()}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>
                        {editingSeller ? "Edit Seller" : "Add New Seller"}
                    </DialogTitle>
                    <DialogDescription>
                        {editingSeller
                            ? "Update seller information"
                            : "Create a new seller profile"}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-4">
                        <h3 className="font-semibold">Business Information</h3>
                        <GstinField
                            value={formData.gstin}
                            onChange={(gstin) => setFormData((prev) => ({ ...prev, gstin }))}
                            onDetails={applyGstDetails}
                        />
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <TextField
                                label="Business Name"
                                required
                                value={formData.businessName}
                                onChange={(businessName) =>
                                    setFormData({
                                        ...formData,
                                        businessName,
                                        ...(!prefixEdited && { invoicePrefix: prefixFromName(businessName) }),
                                    })
                                }
                            />
                            <TextField
                                label="Invoice Prefix"
                                maxLength={5}
                                autoComplete="off"
                                hint={
                                    <>
                                        Numbers look like {formData.invoicePrefix || prefixFromName(formData.businessName)}/
                                        {financialYear()}/001
                                        {editingSeller && ". Invoices already made keep theirs."}
                                    </>
                                }
                                value={formData.invoicePrefix}
                                onChange={(invoicePrefix) => {
                                    setPrefixEdited(true);
                                    setFormData({
                                        ...formData,
                                        invoicePrefix: invoicePrefix.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                                    });
                                }}
                            />
                            <TextField
                                label="PAN"
                                maxLength={10}
                                hint="Filled in from the GSTIN"
                                value={formData.pan}
                                onChange={(pan) => setFormData({ ...formData, pan: pan.toUpperCase() })}
                            />
                        </div>
                        <AddressFields
                            value={formData}
                            onChange={(changes) => setFormData((prev) => ({ ...prev, ...changes }))}
                        />
                    </div>

                    <div className="space-y-4 border-t pt-4">
                        <h3 className="font-semibold">Contact Information</h3>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <TextField
                                label="Phone"
                                type="tel"
                                value={formData.phone}
                                onChange={(phone) => setFormData({ ...formData, phone })}
                            />
                            <TextField
                                label="Email"
                                type="email"
                                value={formData.email}
                                onChange={(email) => setFormData({ ...formData, email })}
                            />
                        </div>
                    </div>

                    <div className="space-y-4 border-t pt-4">
                        <div>
                            <h3 className="font-semibold">Payment Details</h3>
                            <p className="text-xs text-muted-foreground">
                                Printed on invoices, so customers know where to pay. Leave empty to hide.
                            </p>
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <TextField
                                label="Account Holder Name"
                                value={formData.accountHolder}
                                onChange={(accountHolder) => setFormData({ ...formData, accountHolder })}
                            />
                            <TextField
                                label="Bank Name"
                                value={formData.bankName}
                                onChange={(bankName) => setFormData({ ...formData, bankName })}
                            />
                            <TextField
                                label="Account Number"
                                inputMode="numeric"
                                value={formData.accountNumber}
                                onChange={(accountNumber) => setFormData({ ...formData, accountNumber })}
                            />
                            <TextField
                                label="IFSC Code"
                                maxLength={11}
                                value={formData.ifscCode}
                                onChange={(ifscCode) => setFormData({ ...formData, ifscCode: ifscCode.toUpperCase() })}
                            />
                            <TextField
                                label="UPI ID"
                                placeholder="e.g. yourname@bank"
                                value={formData.upiId}
                                onChange={(upiId) => setFormData({ ...formData, upiId })}
                            />
                            <div className="space-y-2">
                                <Label htmlFor="seller-currency">Default Currency</Label>
                                <CurrencySelect
                                    id="seller-currency"
                                    value={formData.currency}
                                    onChange={(currency) => setFormData({ ...formData, currency })}
                                    describedBy="seller-currency-hint"
                                />
                                <p id="seller-currency-hint" className="text-xs text-muted-foreground">
                                    New invoices start in it. You can change it on each invoice.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2 border-t pt-4">
                        <Label htmlFor="seller-terms">Terms &amp; Conditions</Label>
                        <Textarea
                            id="seller-terms"
                            rows={2}
                            value={formData.customField}
                            onChange={(e) =>
                                setFormData({ ...formData, customField: e.target.value })
                            }
                            placeholder="e.g. 50% advance. Late payments are charged 2% per month."
                        />
                        <p className="text-xs text-muted-foreground">
                            Filled in on every new invoice from this seller. You can change it there.
                        </p>
                    </div>

                    <div className="flex items-center space-x-2">
                        <input
                            type="checkbox"
                            id="isDefault"
                            checked={formData.isDefault}
                            onChange={(e) =>
                                setFormData({ ...formData, isDefault: e.target.checked })
                            }
                            className="rounded"
                        />
                        <Label htmlFor="isDefault" className="cursor-pointer">
                            Set as default seller
                        </Label>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onCloseSellerModal}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? "Saving..." : (editingSeller ? "Update" : "Create") + " Seller"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
