"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, CheckCircle2, Lock, Mail, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TextField } from "@/components/forms/text-field";
import { useToast } from "@/hooks/use-toast";
import {
  APP_PASSWORD_PROVIDERS,
  MAIL_PORTS,
  OWN_EMAIL_GUIDE_PATH,
  PROVIDERS,
  type ProviderId,
} from "@/lib/email-providers";
import { formatDate } from "@/lib/utils";

interface SavedAccount {
  provider: ProviderId;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  fromEmail: string;
  verifiedAt: string | null;
  lastError: string;
}

interface Status {
  allowed: boolean;
  isAdmin: boolean;
  planName: string;
  /** How invoices go out without a saved email */
  fallback: "smtp" | "resend" | "none";
  /** False when the server has no EMAIL_ENCRYPTION_KEY */
  available: boolean;
  account: SavedAccount | null;
}

const providerOf = (id: string) => PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[PROVIDERS.length - 1];

function formFrom(account: SavedAccount | null) {
  const preset = PROVIDERS[0];
  return {
    provider: (account?.provider ?? preset.id) as ProviderId,
    host: account?.host ?? preset.host,
    port: String(account?.port ?? preset.port),
    secure: account?.secure ?? preset.secure,
    username: account?.username ?? "",
    password: "",
    fromEmail: account?.fromEmail ?? "",
  };
}

/** "Send from my own email": a Pro seller's own mailbox (SMTP) for invoice emails */
export function SenderEmailCard() {
  const { toast } = useToast();
  const [status, setStatus] = useState<Status | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(formFrom(null));
  const [showServer, setShowServer] = useState(false);

  useEffect(() => {
    fetch("/api/settings/sender-email")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: Status | null) => {
        setStatus(data);
        if (data) setForm(formFrom(data.account));
      })
      .catch(() => setStatus(null));
  }, []);

  if (!status) return null;

  const set = (field: keyof typeof form) => (value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const pickProvider = (id: string) => {
    const preset = providerOf(id);
    setForm((prev) => ({
      ...prev,
      provider: preset.id,
      host: preset.host || (prev.provider === "other" ? prev.host : ""),
      port: String(preset.port),
      secure: preset.secure,
    }));
    setShowServer(preset.id === "other");
  };

  const startEditing = () => {
    setForm(formFrom(status.account));
    setShowServer(status.account?.provider === "other");
    setEditing(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/settings/sender-email", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          port: Number(form.port),
          fromEmail: form.fromEmail.trim() || form.username.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setStatus({ ...status, account: data.account });
      setEditing(false);
      toast({
        title: "Your email is connected",
        description: `A test email was sent to ${data.account.fromEmail}. Invoices will now go out from it.`,
      });
    } catch (error) {
      toast({
        title: "Couldn't connect your email",
        description: error instanceof Error && error.message ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Stop sending from your own email? Your saved details will be deleted.")) return;
    const response = await fetch("/api/settings/sender-email", { method: "DELETE" });
    if (response.ok) {
      setStatus({ ...status, account: null });
      setForm(formFrom(null));
      setEditing(false);
      toast({
        title: "Removed",
        description:
          status.fallback === "smtp"
            ? "Invoices will go through the SMTP mailbox in .env again."
            : "Invoices will be sent by Smart Invoice AI again.",
      });
    }
  };

  const account = status.account;
  const preset = providerOf(form.provider);
  const appSending =
    status.fallback === "smtp" ? (
      <>Your invoice emails go through the SMTP mailbox set in .env.</>
    ) : (
      <>
        Your invoice emails are sent as <span className="font-medium text-foreground">&quot;Your business via Smart Invoice AI&quot;</span>,
        and replies come to your email.
      </>
    );

  let body: React.ReactNode;
  if (!status.allowed) {
    body = (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">{appSending}</p>
        {account && (
          <p className="flex gap-2 rounded-lg bg-neu-bg p-3 text-sm text-neu">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            Your Pro pass ended, so emails no longer go out from {account.fromEmail}. Your details are kept: renew Pro
            to send from it again.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/billing">Upgrade to Pro</Link>
          </Button>
          {account && (
            <Button variant="outline" onClick={remove}>
              <Trash2 className="h-4 w-4" />
              Delete saved details
            </Button>
          )}
        </div>
      </div>
    );
  } else if (!status.available) {
    body = <p className="text-sm text-muted-foreground">Sending from your own email isn&apos;t available right now. {appSending}</p>;
  } else if (account && !editing) {
    body = (
      <div className="space-y-3">
        {account.lastError ? (
          <p role="alert" className="flex gap-2 rounded-lg bg-bad-bg p-3 text-sm text-bad">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              The last email from {account.fromEmail} failed: {account.lastError} Update your details below.
            </span>
          </p>
        ) : (
          <p className="flex gap-2 rounded-lg bg-ok-bg p-3 text-sm text-ok">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Invoices are sent from <span className="font-semibold">{account.fromEmail}</span>
              {account.verifiedAt && ` (working since ${formatDate(account.verifiedAt)})`}. They show up in your own
              Sent folder.
            </span>
          </p>
        )}
        <p className="text-[13px] text-muted-foreground">
          {providerOf(account.provider).label} · {account.host}:{account.port}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={startEditing}>
            Change details
          </Button>
          <Button variant="outline" onClick={remove}>
            <Trash2 className="h-4 w-4" />
            Remove
          </Button>
        </div>
      </div>
    );
  } else if (!editing) {
    body = (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {appSending} {status.isAdmin ? "As an admin" : "On your plan"} you can send them from your own email
          address instead, through your email provider. They&apos;ll show up in your Sent folder.
        </p>
        <Button onClick={startEditing}>
          <Mail className="h-4 w-4" />
          Use my own email
        </Button>
      </div>
    );
  } else {
    body = (
      <form onSubmit={save} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="sender-provider">Email provider</Label>
          <Select value={form.provider} onValueChange={pickProvider}>
            <SelectTrigger id="sender-provider">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PROVIDERS.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            {preset.help}{" "}
            <a
              href={`${OWN_EMAIL_GUIDE_PATH}#${preset.id === "outlook" ? "microsoft" : preset.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-link hover:underline"
            >
              Step-by-step guide
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Email address"
            type="email"
            required
            autoComplete="off"
            value={form.username}
            onChange={set("username")}
            placeholder="you@yourbusiness.com"
          />
          <TextField
            label={APP_PASSWORD_PROVIDERS.includes(form.provider) ? "App Password" : "Password"}
            type="password"
            autoComplete="new-password"
            required={!account}
            value={form.password}
            onChange={set("password")}
            placeholder={account ? "Leave empty to keep the saved one" : ""}
            hint="Stored encrypted. It's never shown again."
          />
        </div>

        {showServer ? (
          <div className="space-y-4 rounded-lg border p-3">
            <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
              <TextField label="Mail server (SMTP)" required value={form.host} onChange={set("host")} placeholder="smtp.yourprovider.com" />
              <div className="space-y-2">
                <Label htmlFor="sender-port">Port</Label>
                <Select
                  value={form.port}
                  onValueChange={(port) => setForm((prev) => ({ ...prev, port, secure: port === "465" }))}
                >
                  <SelectTrigger id="sender-port">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MAIL_PORTS.map((port) => (
                      <SelectItem key={port} value={String(port)}>
                        {port}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="accent-primary"
                checked={form.secure}
                onChange={(e) => set("secure")(e.target.checked)}
              />
              SSL/TLS from the start (usually on for port 465, off for 587)
            </label>
            <TextField
              label="Send from (optional)"
              type="email"
              value={form.fromEmail}
              onChange={set("fromEmail")}
              placeholder={form.username || "Same as the email address"}
              hint="Only if your provider lets you send from an address other than the one you sign in with."
            />
          </div>
        ) : (
          <button type="button" className="text-[13px] font-medium text-link hover:underline" onClick={() => setShowServer(true)}>
            Show server settings
          </button>
        )}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={saving}>
            <Send className="h-4 w-4" />
            {saving ? "Sending a test email..." : "Send test email and save"}
          </Button>
          <Button type="button" variant="outline" onClick={() => setEditing(false)} disabled={saving}>
            Cancel
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          We send a test email to your own address first, and only save your details if it arrives at your mail
          server. Your provider&apos;s own daily limit still applies (about 500 a day for Gmail).
        </p>
      </form>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {status.allowed || status.isAdmin ? <Mail className="h-4 w-4 text-link" /> : <Lock className="h-4 w-4 text-muted-foreground" />}
          Send from my own email
          {!status.allowed && !status.isAdmin && (
            <span className="rounded-full bg-info-bg px-2 py-0.5 text-xs font-medium text-info">Pro</span>
          )}
        </CardTitle>
        <CardDescription>
          Choose which address your invoice emails come from.{" "}
          <a
            href={OWN_EMAIL_GUIDE_PATH}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-medium text-link hover:underline"
          >
            How to set up your email
            <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </CardDescription>
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}
