import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Ticket, CheckCircle2, CircleAlert, History, X, RotateCw } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CLASS_LABELS, lookupPnr, stationLabel, type PnrResult } from "@/lib/rail-data";
import { STORAGE_KEYS, useLocalList, type PnrHistoryItem } from "@/lib/local-store";
import { fetchBookingAsync } from "@/lib/booking-store";

export const Route = createFileRoute("/pnr")({
  head: () => ({
    meta: [
      { title: "PNR Status Check | Rayl" },
      {
        name: "description",
        content:
          "Enter your 10-digit PNR to see coach, berth, chart status and confirmation chances, with one-tap re-checks of recent PNRs.",
      },
      { property: "og:title", content: "PNR Status Check | Rayl" },
      {
        property: "og:description",
        content: "Instant PNR status with coach, berth, chart details and saved PNR history.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PnrPage,
});

function validatePnr(value: string): string | null {
  if (!value) return "Enter your PNR number to check the status.";
  if (/\D/.test(value)) return "PNR numbers contain digits only.";
  if (value.length < 10) return `PNR must be 10 digits — ${10 - value.length} more to go.`;
  if (value.length > 10) return "PNR must be exactly 10 digits.";
  if (/^(\d)\1{9}$/.test(value)) return "That doesn't look like a real PNR. Check your ticket.";
  return null;
}

function PnrPage() {
  const [pnr, setPnr] = useState("");
  const [result, setResult] = useState<PnrResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const history = useLocalList<PnrHistoryItem>(STORAGE_KEYS.pnrHistory, 6);

  const liveHint = touched ? validatePnr(pnr) : null;

  const run = async (value: string) => {
    const problem = validatePnr(value);
    if (problem) {
      setError(problem);
      setResult(null);
      setTouched(true);
      return;
    }
    setError(null);
    try {
      const realBooking = await fetchBookingAsync(value);
      const found = lookupPnr(value, realBooking);
      setResult(found);
      setPnr(value);
      history.add(
        { pnr: value, train: `${found.trainNumber} · ${found.train}`, at: Date.now() },
        (a, b) => a.pnr === b.pnr,
      );
    } catch {
      const fallback = lookupPnr(value);
      setResult(fallback);
      setPnr(value);
    }
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-3xl px-4 py-12">
        <div className="text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Ticket className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold">Check PNR status</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Coach, berth, chart status and confirmation chance — in one screen.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(pnr);
          }}
          className="mt-8 rounded-2xl border border-border bg-card p-5 shadow-rail"
        >
          <div className="flex items-baseline justify-between">
            <Label htmlFor="pnr">10-digit PNR number</Label>
            <span className="font-mono text-xs text-muted-foreground" aria-hidden="true">
              {pnr.length}/10
            </span>
          </div>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <Input
              id="pnr"
              inputMode="numeric"
              maxLength={10}
              placeholder="e.g. 4728193056"
              value={pnr}
              onChange={(e) => {
                setPnr(e.target.value.replace(/\D/g, ""));
                setTouched(true);
                setError(null);
              }}
              onBlur={() => setTouched(true)}
              aria-describedby="pnr-help"
              {...(error || liveHint
                ? { "aria-invalid": true, "aria-errormessage": "pnr-error" }
                : {})}
              className="h-12 font-mono text-lg tracking-[0.2em]"
            />
            <Button type="submit" size="lg" className="h-12 sm:px-10">
              Check status
            </Button>
          </div>
          <p id="pnr-help" className="mt-2 text-xs text-muted-foreground">
            Digits only. Your PNR is printed on the top-left of your ticket.
          </p>
          {(error ?? liveHint) && (
            <p
              id="pnr-error"
              role={error ? "alert" : undefined}
              className="mt-2 inline-flex items-center gap-1.5 text-sm text-destructive"
            >
              <CircleAlert className="size-4" aria-hidden="true" /> {error ?? liveHint}
            </p>
          )}
          {!error && !liveHint && pnr.length === 10 && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-success">
              <CheckCircle2 className="size-4" aria-hidden="true" /> Looks good — press check
              status.
            </p>
          )}
        </form>

        {history.items.length > 0 && (
          <section aria-labelledby="pnr-history" className="mt-6">
            <div className="flex items-center gap-2">
              <History className="size-4 text-muted-foreground" aria-hidden="true" />
              <h2 id="pnr-history" className="text-sm font-semibold">
                Recent PNRs
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="ml-auto min-h-11"
                onClick={history.clear}
              >
                Clear all
              </Button>
            </div>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {history.items.map((h) => (
                <li
                  key={h.pnr}
                  className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => run(h.pnr)}
                    className="min-h-11 flex-1 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    aria-label={`Re-check PNR ${h.pnr.split("").join(" ")}`}
                  >
                    <span className="font-mono text-sm font-semibold">{h.pnr}</span>
                    <span className="block truncate text-xs text-muted-foreground">{h.train}</span>
                  </button>
                  <RotateCw className="size-4 text-muted-foreground" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => history.remove((x) => x.pnr === h.pnr)}
                    aria-label={`Remove PNR ${h.pnr} from history`}
                    className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {result && (
          <section
            aria-live="polite"
            aria-label="PNR result"
            className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-rail"
          >
            <div className="rail-hero flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <p className="font-mono text-xs opacity-80">PNR {result.pnr}</p>
                <h2 className="mt-1 font-display text-xl font-bold">
                  {result.trainNumber} · {result.train}
                </h2>
                <p className="mt-1 text-sm opacity-90">
                  {stationLabel(result.from)} → {stationLabel(result.to)} · {result.date}
                </p>
              </div>
              <Badge variant="secondary" className="h-8 px-3 text-sm">
                {CLASS_LABELS[result.cls]}
              </Badge>
            </div>

            <div className="flex items-center gap-2 border-b border-border px-5 py-3 text-sm">
              {result.chartPrepared ? (
                <>
                  <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
                  <span className="font-medium text-success">Chart prepared</span>
                </>
              ) : (
                <>
                  <CircleAlert className="size-4 text-warning-foreground" aria-hidden="true" />
                  <span className="font-medium">Chart not prepared yet</span>
                </>
              )}
            </div>

            <ul className="divide-y divide-border">
              {result.passengers.map((p, i) => (
                <li key={i} className="flex flex-wrap items-center gap-3 px-5 py-4">
                  <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-sm font-semibold">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">Booking status {p.booking}</p>
                  </div>
                  <span
                    className={`rounded-lg px-3 py-1.5 font-mono text-sm ${
                      p.current.startsWith("CNF")
                        ? "bg-success/12 text-success"
                        : "bg-warning/20 text-warning-foreground"
                    }`}
                  >
                    {p.current}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
