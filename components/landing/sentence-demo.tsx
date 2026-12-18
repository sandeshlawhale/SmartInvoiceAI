"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, Sparkles } from "lucide-react";
import { amountInWords } from "@/lib/amount-in-words";
import { cn, formatCurrency } from "@/lib/utils";
import { SCENARIOS, sentenceOf, totalsOf, type Scenario, type TokenKind } from "@/components/landing/demo-scenarios";

/** Words in the sentence: they follow the theme */
const TOKEN_STYLES: Record<TokenKind, { word: string; label: string }> = {
  customer: {
    word: "bg-violet-100 text-violet-800 dark:bg-violet-400/15 dark:text-violet-200",
    label: "text-violet-700 dark:text-violet-300",
  },
  item: {
    word: "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200",
    label: "text-amber-800 dark:text-amber-300",
  },
  amount: {
    word: "bg-teal-100 text-teal-800 dark:bg-teal-400/15 dark:text-teal-200",
    label: "text-teal-700 dark:text-teal-300",
  },
  place: {
    word: "bg-rose-100 text-rose-800 dark:bg-rose-400/15 dark:text-rose-200",
    label: "text-rose-700 dark:text-rose-300",
  },
};

/** The same words where they land on the invoice; paper is light in both themes */
const PAPER_STYLES: Record<TokenKind, string> = {
  customer: "bg-violet-100/70 shadow-[inset_0_-2px_0_rgb(167_139_250)]",
  item: "bg-amber-100/80 shadow-[inset_0_-2px_0_rgb(251_191_36)]",
  amount: "bg-teal-100/70 shadow-[inset_0_-2px_0_rgb(45_212_191)]",
  place: "bg-rose-100/70 shadow-[inset_0_-2px_0_rgb(251_113_133)]",
};

const money = (amount: number) => formatCurrency(amount);

export function SentenceDemo({ qr }: { qr: string }) {
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(0);
  const [filled, setFilled] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const [reduced, setReduced] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const scenario = SCENARIOS[index];
  const length = sentenceOf(scenario).length;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Runs only while it can be seen: on screen, in a visible tab
  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    let onScreen = false;
    const update = () => setInView(onScreen && document.visibilityState === "visible");
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    });
    observer.observe(node);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const show = useCallback((next: number) => {
    setIndex(next);
    setTyped(0);
    setFilled(false);
  }, []);

  useEffect(() => {
    // Reduced motion: the finished invoice, with no typing
    if (reduced) {
      setTyped(length);
      setFilled(true);
      return;
    }
    if (!inView) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (typed < length) {
      const pause = typed === 0 ? 600 : 22 + Math.random() * 38;
      timer = setTimeout(() => setTyped((count) => count + 1), pause);
    } else if (!filled) {
      timer = setTimeout(() => setFilled(true), 500);
    } else if (playing) {
      timer = setTimeout(() => show((index + 1) % SCENARIOS.length), 6500);
    }
    return () => clearTimeout(timer);
  }, [typed, filled, inView, reduced, playing, index, length, show]);

  const totals = totalsOf(scenario);
  const status = !filled ? (typed < length ? "Typing" : "Filling in") : "Filled. Check it before you save.";

  return (
    <div ref={rootRef} className="relative">
      {/* The examples: the label and the play/pause icon share the top row; the tabs join
          them only where all three fit on one line (from sm, and from xl beside the headline) */}
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="font-ledger text-xs uppercase tracking-[0.14em] text-muted-foreground">Try it as a</p>
        <div className="order-3 basis-full sm:order-2 sm:basis-auto lg:order-3 lg:basis-full xl:order-2 xl:basis-auto">
          <div className="inline-flex flex-wrap gap-1 rounded-full border bg-card/70 p-1 backdrop-blur" role="group" aria-label="Example business">
            {SCENARIOS.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={i === index}
                onClick={() => {
                  setPlaying(false);
                  show(i);
                }}
                className={cn(
                  "h-8 rounded-full px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-sm:h-10",
                  i === index ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.tab}
              </button>
            ))}
          </div>
        </div>
        {/* Pause, for anyone who wants the examples to stop changing: just the icon, with a
            larger invisible hit area so it stays easy to tap */}
        {!reduced && (
          <button
            type="button"
            onClick={() => setPlaying((value) => !value)}
            aria-label={playing ? "Pause the examples" : "Play the examples"}
            title={playing ? "Pause" : "Play"}
            className="order-2 -mr-2 ml-auto grid h-9 w-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-sm:h-10 max-sm:w-10 sm:order-3 lg:order-2 xl:order-3"
          >
            {playing ? <Pause className="h-4 w-4" strokeWidth={1.75} /> : <Play className="h-4 w-4" strokeWidth={1.75} />}
          </button>
        )}
    </div>

      <figure className="relative">
        <figcaption className="sr-only">
          Example: the sentence “{sentenceOf(scenario)}” becomes tax invoice {scenario.invoiceNumber} from{" "}
          {scenario.seller.name} to {scenario.buyer.name}, {totals.rate}% GST as{" "}
          {scenario.taxType === "intra" ? "CGST and SGST" : "IGST"}, total {money(totals.total)}.
        </figcaption>

        {/* What gets typed */}
        <div aria-hidden="true" className="relative z-10 rounded-2xl border bg-card/90 p-4 shadow-sm backdrop-blur">
          <div className="flex items-center gap-2 text-[13px]">
            <Sparkles className="h-4 w-4 text-link" />
            <span className="whitespace-nowrap font-semibold">AI Auto Fill</span>
            <span className="ml-auto text-right font-ledger text-[10.5px] uppercase leading-snug tracking-[0.08em] text-muted-foreground sm:text-[11px] sm:tracking-[0.12em]">
              {status}
            </span>
          </div>
          {/* Room for the longest example, three lines where the card is narrow, so switching
              examples doesn't move the invoice */}
          <p className="mt-2 min-h-[7.05em] text-[14px] leading-[2.35] sm:min-h-[4.7em] sm:text-[15px] lg:min-h-[7.05em] xl:min-h-[4.7em]">
            <Sentence scenario={scenario} typed={typed} />
            {!reduced && (
              <span className="ml-0.5 inline-block h-[1.15em] w-[2px] translate-y-[3px] bg-primary animate-[caret-blink_1.05s_steps(1)_infinite]" />
            )}
          </p>
        </div>

        <div aria-hidden="true" className="relative -mt-3 px-2 sm:px-6">
          {/* A pad of invoices underneath */}
          <div className="absolute inset-x-6 bottom-[-10px] top-6 rotate-[1.6deg] rounded-[10px] bg-paper opacity-60 paper-shadow sm:inset-x-10" />
          <div className="absolute inset-x-4 bottom-[-5px] top-5 -rotate-[1.2deg] rounded-[10px] bg-paper opacity-80 paper-shadow sm:inset-x-8" />
          {/* Every example's invoice in the same cell, only the current one visible: the cell
              always has the height of the tallest, so switching examples never moves the page */}
          <div className="relative grid">
            {SCENARIOS.map((item, i) => (
              <div key={item.id} className={cn("[grid-area:1/1]", i !== index && "invisible")}>
                <Paper scenario={item} filled={i === index && filled} qr={qr} />
              </div>
            ))}
          </div>
        </div>
      </figure>
    </div>
  );
}

function Sentence({ scenario, typed }: { scenario: Scenario; typed: number }) {
  let offset = 0;
  return (
    <>
      {scenario.tokens.map((token, i) => {
        const start = offset;
        offset += token.text.length;
        const shown = Math.max(0, Math.min(token.text.length, typed - start));
        if (shown === 0) return null;
        const text = token.text.slice(0, shown);
        const done = shown === token.text.length;
        if (!token.kind || !done) return <span key={i}>{text}</span>;
        const style = TOKEN_STYLES[token.kind];
        return (
          // The label sits in the flow under its word, so two tagged words side by side
          // ("2 jeans") push apart instead of running their labels together
          <span key={i} className="inline-flex flex-col items-start whitespace-nowrap">
            <span className={cn("rounded-md px-1 py-0.5 leading-[1.35] transition-colors duration-300", style.word)}>{text}</span>
            <span
              className={cn(
                "-mb-[11px] mt-px h-2.5 pl-1 pr-1.5 font-ledger text-[9.5px] font-medium uppercase leading-none tracking-[0.08em]",
                style.label
              )}
            >
              {token.label}
            </span>
          </span>
        );
      })}
    </>
  );
}

interface FillProps {
  kind?: TokenKind;
  show: boolean;
  /** Order in which it appears */
  step: number;
  className?: string;
  children: React.ReactNode;
}

/** A value on the invoice: a grey bar until AI Auto Fill writes it in */
function Fill({ kind, show, step, className, children }: FillProps) {
  return (
    <span className={cn("relative inline-block max-w-full align-top", className)}>
      <span
        className={cn(
          "inline-block max-w-full rounded-[3px] px-0.5 transition-[opacity,transform] duration-500 ease-out",
          show ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0",
          kind && PAPER_STYLES[kind]
        )}
        style={{ transitionDelay: show ? `${step * 60}ms` : "0ms" }}
      >
        {children}
      </span>
      <span
        className={cn(
          "absolute inset-x-0.5 top-1/2 h-[0.65em] -translate-y-1/2 rounded-sm bg-slate-200 transition-opacity duration-300",
          show ? "opacity-0" : "opacity-100"
        )}
      />
    </span>
  );
}

function Paper({ scenario, filled, qr }: { scenario: Scenario; filled: boolean; qr: string }) {
  const { seller, buyer, items } = scenario;
  const totals = totalsOf(scenario);
  const intra = scenario.taxType === "intra";
  let step = 0;
  const next = () => step++;

  return (
    <div className="paper-shadow relative h-full rounded-[10px] bg-paper px-4 pb-4 pt-5 text-[11px] leading-[1.5] text-slate-600 sm:px-5 sm:text-[12px]">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-blue-600 text-[11px] font-semibold text-white">
            {seller.initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold leading-tight text-slate-900">{seller.name}</p>
            <p className="font-ledger text-[10.5px] text-slate-500">GSTIN {seller.gstin}</p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[15px] font-semibold leading-tight text-blue-700 sm:text-[17px]">Tax Invoice</p>
          <p className="font-ledger text-[10.5px] text-slate-900">{scenario.invoiceNumber}</p>
        </div>
      </div>

      {/* Buyer on the left; dates and place of supply as a key-value block on the right */}
      <div className="mt-3 grid gap-x-4 gap-y-2 border-t border-slate-200 pt-2.5 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="text-[10.5px] text-slate-500">Bill to</p>
          <Fill kind="customer" show={filled} step={next()} className="text-[12.5px] font-semibold text-slate-900">
            {buyer.name}
          </Fill>
          <div>
            <Fill kind={buyer.address ? "customer" : undefined} show={filled} step={next()}>
              {[buyer.address, buyer.city].filter(Boolean).join(", ")}, {buyer.state}
            </Fill>
          </div>
          <div className="truncate">
            <Fill
              kind={buyer.gstin && !scenario.buyerNote ? "customer" : undefined}
              show={filled}
              step={next()}
              className="font-ledger text-[10.5px]"
            >
              {buyer.gstin ? `GSTIN ${buyer.gstin}` : "Unregistered buyer"}
            </Fill>
            {scenario.buyerNote && (
              <span className={cn("ml-1.5 text-[10.5px] italic text-slate-400 transition-opacity duration-500", filled ? "opacity-100" : "opacity-0")}>
                {scenario.buyerNote}
              </span>
            )}
          </div>
        </div>
        <dl className="space-y-0.5 self-start">
          {/* A value that doesn't fit beside its label moves whole to the next line */}
          <div className="flex flex-wrap justify-between gap-x-2">
            <dt className="whitespace-nowrap text-slate-500">Invoice date</dt>
            <dd className="ml-auto whitespace-nowrap font-medium text-slate-900">17 Dec 2026</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-x-2">
            <dt className="whitespace-nowrap text-slate-500">Due date</dt>
            <dd className="ml-auto whitespace-nowrap font-medium text-slate-900">1 Jan 2027</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-x-2">
            <dt className="whitespace-nowrap text-slate-500">Place of supply</dt>
            <dd className="ml-auto whitespace-nowrap text-right">
              <Fill kind="place" show={filled} step={next()} className="font-medium text-slate-900">
                {buyer.state} ({buyer.stateCode})
              </Fill>
            </dd>
          </div>
        </dl>
      </div>

      <table className="mt-3 w-full table-fixed border-collapse">
        <thead>
          <tr className="border-b-[1.5px] border-blue-600 text-left font-semibold text-slate-900">
            <th className="w-[40%] py-1 font-semibold sm:w-[42%]">Description</th>
            <th className="w-[9%] py-1 text-right font-semibold">Qty</th>
            <th className="py-1 pl-2 text-right font-semibold">Rate</th>
            <th className="w-[9%] py-1 text-right font-semibold max-sm:hidden">GST</th>
            <th className="py-1 pl-2 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody className="align-top">
          {/* Room for two rows, so switching examples doesn't move the page */}
          {[0, 1].map((row) => {
            const item = items[row];
            if (!item) {
              return (
                <tr key={row} className="h-[34px]">
                  <td colSpan={5} />
                </tr>
              );
            }
            const amount = item.price * item.quantity;
            return (
              <tr key={row} className="h-[34px] border-b border-slate-200">
                <td className="py-1.5 pr-2">
                  <Fill kind="item" show={filled} step={next()} className="font-medium text-slate-900">
                    {item.name}
                  </Fill>{" "}
                  <span className={cn("font-ledger text-[10px] text-slate-400 transition-opacity duration-500 sm:text-[10.5px]", filled ? "opacity-100" : "opacity-0")}>
                    {item.hsn.length > 4 ? "SAC" : "HSN"} {item.hsn}
                  </span>
                  {item.includes && (
                    <div>
                      <Fill kind="item" show={filled} step={next()} className="text-[10.5px]">
                        + {item.includes}
                      </Fill>
                    </div>
                  )}
                </td>
                <td className="py-1.5 text-right">
                  <Fill kind="amount" show={filled} step={next()} className="tabular-nums text-slate-900">
                    {item.quantity}
                  </Fill>
                </td>
                <td className="py-1.5 pl-2 text-right">
                  <Fill kind="amount" show={filled} step={next()} className="tabular-nums text-slate-900">
                    {money(item.price)}
                  </Fill>
                </td>
                <td className="py-1.5 text-right tabular-nums max-sm:hidden">{item.gst}%</td>
                <td className="py-1.5 pl-2 text-right">
                  <Fill show={filled} step={next()} className="font-medium tabular-nums text-slate-900">
                    {money(amount)}
                  </Fill>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Payment and the GST note on the left, totals on the right */}
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-4 sm:gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="" className="h-12 w-12 rounded-sm" />
            <p className="leading-snug">
              Scan to pay
              <br />
              <span className="font-medium tabular-nums text-slate-900">{filled ? money(totals.total) : "₹—"}</span>
            </p>
          </div>
          <p
            className={cn(
              "rounded-md border border-dashed border-rose-300 bg-rose-50/70 px-2 py-1 text-[10.5px] leading-snug text-rose-900 transition-opacity duration-500",
              filled ? "opacity-100" : "opacity-0"
            )}
            style={{ transitionDelay: filled ? `${step * 60}ms` : "0ms" }}
          >
            <span className="font-ledger font-medium uppercase tracking-[0.08em]">GST check</span>{" "}
            {seller.state} to {buyer.state}: {intra ? "same state, so CGST + SGST" : "different states, so IGST"}
          </p>
        </div>

        <dl className="space-y-0.5 tabular-nums">
          <Row label="Subtotal" value={money(totals.subtotal)} show={filled} step={next()} />
          {intra ? (
            <>
              <Row label={`CGST (${totals.rate / 2}%)`} value={money(totals.tax / 2)} show={filled} step={next()} kind="place" />
              <Row label={`SGST (${totals.rate / 2}%)`} value={money(totals.tax / 2)} show={filled} step={next()} kind="place" />
            </>
          ) : (
            <Row label={`IGST (${totals.rate}%)`} value={money(totals.tax)} show={filled} step={next()} kind="place" />
          )}
          <div className="!mt-1.5 flex items-baseline justify-between gap-2 border-t-[1.5px] border-blue-600 pt-1.5">
            <dt className="font-semibold text-slate-900">Grand total</dt>
            <dd>
              <Fill show={filled} step={next()} className="text-[15px] font-semibold text-blue-700 sm:text-[17px]">
                {money(totals.total)}
              </Fill>
            </dd>
          </div>
          <p className={cn("text-right text-[10.5px] leading-snug text-slate-500 transition-opacity duration-500", filled ? "opacity-100" : "opacity-0")}>
            {amountInWords(totals.total)}
          </p>
        </dl>
      </div>
    </div>
  );
}

interface RowProps {
  label: string;
  value: string;
  show: boolean;
  step: number;
  kind?: TokenKind;
}

function Row({ label, value, show, step, kind }: RowProps) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt>
        {kind ? (
          <Fill kind={kind} show={show} step={step}>
            {label}
          </Fill>
        ) : (
          label
        )}
      </dt>
      <dd>
        <Fill show={show} step={step} className="text-slate-900">
          {value}
        </Fill>
      </dd>
    </div>
  );
}
