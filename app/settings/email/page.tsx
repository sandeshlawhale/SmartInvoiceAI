"use client";

import React, { useState, useEffect, useRef } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ListSkeleton, PageIntro } from "@/components/layout/list-page";
import { fillEmailTemplate } from "@/lib/email-template";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Save } from "lucide-react";

export default function EmailSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [reviewLink, setReviewLink] = useState("");
  const [signature, setSignature] = useState("");
  
  // Track which input has focus
  const [lastFocusedField, setLastFocusedField] = useState<"subject" | "body" | "signature">("body");

  const subjectRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const signatureRef = useRef<HTMLTextAreaElement>(null);

  const { toast } = useToast();

  useEffect(() => {
    async function loadEmailSettings() {
      try {
        const response = await fetch("/api/settings/email");
        if (response.ok) {
          const data = await response.json();
          if (data) {
            setSubject(data.emailSubject || "Invoice {{invoiceNumber}} from {{businessName}}");
            setBody(data.emailBody || "");
            setReviewLink(data.reviewLink || "");
            setSignature(data.emailSignature || "");
          }
        }
      } catch (error) {
        console.error("Error loading email settings:", error);
      } finally {
        setLoading(false);
      }
    }
    loadEmailSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch("/api/settings/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailSubject: subject,
          emailBody: body,
          reviewLink,
          emailSignature: signature,
        }),
      });

      if (response.ok) {
        toast({
          title: "Settings Saved",
          description: "Your email template settings have been updated.",
        });
      } else {
        throw new Error("Failed to save settings");
      }
    } catch (error) {
      console.error("Save settings error:", error);
      toast({
        title: "Error",
        description: "Failed to save email settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const insertVariable = (variable: string) => {
    let inputEl: HTMLInputElement | HTMLTextAreaElement | null = null;
    let currentValue = "";
    let setter: (val: string) => void = () => {};

    if (lastFocusedField === "subject") {
      inputEl = subjectRef.current;
      currentValue = subject;
      setter = setSubject;
    } else if (lastFocusedField === "body") {
      inputEl = bodyRef.current;
      currentValue = body;
      setter = setBody;
    } else if (lastFocusedField === "signature") {
      inputEl = signatureRef.current;
      currentValue = signature;
      setter = setSignature;
    }

    if (!inputEl) return;

    const start = inputEl.selectionStart || 0;
    const end = inputEl.selectionEnd || 0;
    const before = currentValue.substring(0, start);
    const after = currentValue.substring(end);
    const newValue = before + variable + after;

    setter(newValue);

    // Refocus and place cursor after the variable
    setTimeout(() => {
      if (inputEl) {
        inputEl.focus();
        inputEl.setSelectionRange(start + variable.length, start + variable.length);
      }
    }, 0);
  };

  const variables = [
    { name: "{{customerName}}", desc: "Customer's Name", sample: "Rohan Gupta" },
    { name: "{{businessName}}", desc: "Your Business Name", sample: "Your Business" },
    { name: "{{invoiceNumber}}", desc: "Invoice ID", sample: "INV/26-27/001" },
    { name: "{{invoiceDate}}", desc: "Date of Issue", sample: formatDate("2026-12-15") },
    { name: "{{totalAmount}}", desc: "Grand Total", sample: formatCurrency(3150) },
    { name: "{{amountDue}}", desc: "Amount To Pay Now", sample: formatCurrency(3150) },
    { name: "{{dueDate}}", desc: "Due Date", sample: formatDate("2026-12-30") },
  ];

  const preview = fillEmailTemplate(
    { subject, body, reviewLink, signature },
    Object.fromEntries(variables.map((v) => [v.name, v.sample]))
  );

  if (loading) {
    return (
      <DashboardLayout>
        <ListSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <PageIntro>
        Configure the default subject, message, and review links for your invoice emails.
      </PageIntro>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Template Configuration</CardTitle>
            <CardDescription>Modify the subject line, body text, and email footer.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="emailSubject">Email Subject</Label>
              <Input
                id="emailSubject"
                ref={subjectRef}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                onFocus={() => setLastFocusedField("subject")}
                placeholder="Invoice {{invoiceNumber}} from {{businessName}}"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="emailBody">Email Body</Label>
              <Textarea
                id="emailBody"
                ref={bodyRef}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                onFocus={() => setLastFocusedField("body")}
                rows={12}
                placeholder="Write your email template body here..."
                className="min-h-[280px] resize-y"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reviewLink">Review Link (Optional)</Label>
              <Input
                id="reviewLink"
                value={reviewLink}
                onChange={(e) => setReviewLink(e.target.value)}
                placeholder="https://g.page/r/your-review-url"
              />
              <p className="text-xs text-muted-foreground">
                If left empty, the review section block will be omitted from emails.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="emailSignature">Email Signature (Optional)</Label>
              <Textarea
                id="emailSignature"
                ref={signatureRef}
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                onFocus={() => setLastFocusedField("signature")}
                rows={4}
                placeholder="Your Name&#10;Your Title&#10;Email / Phone&#10;Website"
                className="resize-y"
              />
              <p className="text-xs text-muted-foreground">
                This signature will automatically append to the end of every invoice email.
              </p>
            </div>

            <div className="flex justify-end">
              <Button onClick={handleSave} disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Template"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="min-w-0 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Available Variables</CardTitle>
              <CardDescription>
                Click a variable to insert it at your cursor in the Subject, Body, or Signature.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="divide-y">
                {variables.map((v) => (
                  <button
                    key={v.name}
                    type="button"
                    onClick={() => insertVariable(v.name)}
                    className="group flex min-h-10 w-full flex-wrap items-center justify-between gap-x-3 rounded py-2 text-left text-[13px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-11"
                  >
                    <span className="font-medium text-link group-hover:underline">{v.name}</span>
                    <span className="text-muted-foreground">{v.desc}</span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                <strong className="font-semibold text-foreground">Pro Tip:</strong> Placeholders are
                replaced with dynamic values in real-time before sending the invoice email to your
                clients.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>What your customer sees</CardTitle>
              <CardDescription>With sample details filled in.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 break-words text-sm">
              <p className="font-semibold">{preview.subject}</p>
              <p className="whitespace-pre-line text-[13px] leading-relaxed">{preview.body}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
