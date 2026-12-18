"use client";

import React, { useState, useEffect, useRef } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ListSkeleton } from "@/components/layout/list-page";
import { SenderEmailCard } from "@/components/settings/sender-email-card";
import { fillEmailTemplate } from "@/lib/email-template";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Eye, Lightbulb, Paperclip, Pencil, Save } from "lucide-react";

const VARIABLES = [
  { name: "{{customerName}}", desc: "Customer's name", sample: "Rohan Gupta" },
  { name: "{{businessName}}", desc: "Your business name", sample: "Your Business" },
  { name: "{{invoiceNumber}}", desc: "Invoice number", sample: "INV/26-27/001" },
  { name: "{{invoiceDate}}", desc: "Date of issue", sample: formatDate("2026-12-15") },
  { name: "{{dueDate}}", desc: "Due date", sample: formatDate("2026-12-30") },
  { name: "{{totalAmount}}", desc: "Grand total", sample: formatCurrency(6300) },
  { name: "{{amountDue}}", desc: "Amount to pay now", sample: formatCurrency(3150) },
];

const MODES = [
  { value: "edit", label: "Edit", icon: Pencil },
  { value: "preview", label: "Preview", icon: Eye },
] as const;

export default function EmailSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<"edit" | "preview">("edit");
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
    setMode("edit");

    // Refocus and place cursor after the variable
    setTimeout(() => {
      if (inputEl) {
        inputEl.focus();
        inputEl.setSelectionRange(start + variable.length, start + variable.length);
      }
    }, 0);
  };

  const tips = [
    ...VARIABLES,
    { name: "{{reviewLink}}", desc: "Your review link", sample: reviewLink || "Not set yet" },
  ];

  const preview = fillEmailTemplate(
    { subject, body, reviewLink, signature },
    Object.fromEntries(VARIABLES.map((v) => [v.name, v.sample]))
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
      <div className="mb-5">
        <SenderEmailCard />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
        <Card>
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
            <div className="min-w-0 space-y-1">
              <CardTitle>Template Configuration</CardTitle>
              <CardDescription>
                {mode === "edit"
                  ? "Modify the subject line, body text, and email footer."
                  : "How the email will look, with sample details filled in."}
              </CardDescription>
            </div>
            <div role="group" aria-label="Template view" className="flex gap-1">
              {MODES.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  onClick={() => setMode(value)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring max-lg:h-11",
                    mode === value ? "bg-info-bg text-info" : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {mode === "preview" && (
              <div className="overflow-hidden rounded-lg border break-words">
                <div className="space-y-1 border-b px-5 py-4">
                  <p className="font-semibold">{preview.subject || "(No subject)"}</p>
                  <p className="text-[13px] text-muted-foreground">To: Rohan Gupta</p>
                </div>
                <div className="bg-desk px-4 py-6 sm:py-8">
                  <div className="mx-auto max-w-[600px] whitespace-pre-line rounded-lg border bg-card p-5 text-base leading-relaxed sm:p-8">
                    {preview.body || (
                      <span className="text-muted-foreground">The email body is empty.</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 border-t px-5 py-3 text-[13px]">
                  <Paperclip className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0">Invoice-INV-26-27-001.pdf</span>
                </div>
              </div>
            )}

            {/* Only hidden in the preview, so a variable still goes in at the cursor */}
            <div className={cn("space-y-5", mode === "preview" && "hidden")}>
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
            </div>

            <div className="flex justify-end">
              <Button onClick={handleSave} disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Template"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:sticky lg:top-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-link" />
              Tip: add variables
            </CardTitle>
            <CardDescription>
              Each one is replaced with the invoice&apos;s own details. Click one to insert it at your
              cursor in the subject, body, or signature.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {tips.map((v) => (
                <button
                  key={v.name}
                  type="button"
                  onClick={() => insertVariable(v.name)}
                  className="group block w-full rounded py-2 text-left text-[13px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="block font-medium text-link group-hover:underline">{v.name}</span>
                  <span className="block break-words text-muted-foreground">
                    {v.desc}: <span className="text-foreground">{v.sample}</span>
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
