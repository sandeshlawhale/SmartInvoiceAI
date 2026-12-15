"use client";

import React, { useState, useEffect, useRef } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Mail, Save, Sparkles, AlertCircle } from "lucide-react";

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
    { name: "{{customerName}}", desc: "Customer's Name" },
    { name: "{{businessName}}", desc: "Your Business Name" },
    { name: "{{invoiceNumber}}", desc: "Invoice ID" },
    { name: "{{invoiceDate}}", desc: "Date of Issue" },
    { name: "{{totalAmount}}", desc: "Grand Total" },
    { name: "{{dueDate}}", desc: "Due Date" },
  ];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6 max-w-4xl mx-auto">
          <div className="space-y-2">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-5 w-80" />
          </div>
          <Card>
            <CardContent className="p-6 space-y-6">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl mx-auto pb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent flex items-center gap-2">
            <Mail className="h-8 w-8 text-primary" /> Email Template
          </h1>
          <p className="text-muted-foreground mt-1">
            Configure the default subject, message, and review links for your invoice emails.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main settings form */}
          <div className="md:col-span-2 space-y-6">
            <Card className="border-border/60 shadow-md">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">Template Configuration</CardTitle>
                <CardDescription>
                  Modify the subject line, body text, and email footer.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="emailSubject" className="font-semibold text-sm">
                    Email Subject
                  </Label>
                  <Input
                    id="emailSubject"
                    ref={subjectRef}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    onFocus={() => setLastFocusedField("subject")}
                    placeholder="Invoice {{invoiceNumber}} from {{businessName}}"
                    className="focus-visible:ring-primary/50"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emailBody" className="font-semibold text-sm">
                    Email Body
                  </Label>
                  <Textarea
                    id="emailBody"
                    ref={bodyRef}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    onFocus={() => setLastFocusedField("body")}
                    rows={12}
                    placeholder="Write your email template body here..."
                    className="font-sans resize-y focus-visible:ring-primary/50 min-h-[300px]"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="reviewLink" className="font-semibold text-sm">
                      Review Link <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
                    </Label>
                  </div>
                  <Input
                    id="reviewLink"
                    value={reviewLink}
                    onChange={(e) => setReviewLink(e.target.value)}
                    placeholder="https://g.page/r/your-review-url"
                    className="focus-visible:ring-primary/50"
                  />
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <AlertCircle className="h-3 w-3 text-muted-foreground shrink-0" />
                    If left empty, the review section block will be omitted from emails.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emailSignature" className="font-semibold text-sm">
                    Email Signature <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
                  </Label>
                  <Textarea
                    id="emailSignature"
                    ref={signatureRef}
                    value={signature}
                    onChange={(e) => setSignature(e.target.value)}
                    onFocus={() => setLastFocusedField("signature")}
                    rows={4}
                    placeholder="Your Name&#10;Your Title&#10;Email / Phone&#10;Website"
                    className="font-mono text-xs resize-y focus-visible:ring-primary/50"
                  />
                  <p className="text-xs text-muted-foreground">
                    This signature will automatically append to the end of every invoice email.
                  </p>
                </div>

                <div className="flex justify-end pt-2">
                  <Button onClick={handleSave} disabled={saving} className="px-6 flex items-center gap-2">
                    {saving ? (
                      "Saving..."
                    ) : (
                      <>
                        <Save className="h-4 w-4" /> Save Template
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Placeholders / Instructions helper */}
          <div className="space-y-6">
            <Card className="border-border/60 shadow-md sticky top-6 bg-accent/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-md flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" /> Available Variables
                </CardTitle>
                <CardDescription className="text-xs">
                  Click on any variable below to insert it at your cursor in the active input field (Subject, Body, or Signature).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 gap-2">
                  {variables.map((v) => (
                    <button
                      key={v.name}
                      type="button"
                      onClick={() => insertVariable(v.name)}
                      className="flex flex-col items-start p-2 rounded-lg bg-card border border-border/40 hover:border-primary/50 hover:bg-primary/5 text-left transition-all group"
                    >
                      <span className="text-xs font-mono font-semibold text-primary group-hover:text-blue-600">
                        {v.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground mt-0.5">
                        {v.desc}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-4 p-3 rounded-lg bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-900/40">
                  <p className="text-[11px] text-yellow-800 dark:text-yellow-400 font-medium">
                    Pro Tip
                  </p>
                  <p className="text-[10px] text-yellow-700 dark:text-yellow-500 mt-1 leading-relaxed">
                    Placeholders are replaced with dynamic values in real-time before sending the invoice email to your clients.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
