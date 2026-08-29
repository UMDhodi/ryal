import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Radio, RefreshCw, TriangleAlert, Pause, Play } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchLiveStatus, relativeTime, type LiveStatus } from "@/lib/rail-api";

type LiveSearch = { train?: string };

export const Route = createFileRoute("/live")({
  validateSearch: (search: Record<string, unknown>): LiveSearch => ({
    train: (search["train"] as string) || "",
  }),
  head: () => ({
    meta: [
      { title: "Live Train Running Status | Rayl" },
      {
        name: "description",
        content:
          "Track a train's running status station by station with auto-refreshing delays, platform numbers and expected arrival times.",
      },
      { property: "og:title", content: "Live Train Running Status | Rayl" },
      {
        property: "og:description",
        content: "Auto-refreshing station-by-station progress, delays and platforms for any train.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LivePage,
});

const POLL_MS = 30000;

function LivePage() {
  const search = Route.useSearch();
  const [number, setNumber] = useState(search.train || "");
  const [query, setQuery] = useState(search.train || "");
  const [status, setStatus] = useState<LiveStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failures, setFailures] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [paused, setPaused] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const requestId = useRef(0);

  const load = useCallback(async (trainNumber: string) => {
    if (!trainNumber || trainNumber.trim().length !== 5) {
      setStatus(null);
      setRefreshing(false);
      return;
    }
    const id = ++requestId.current;
    setRefreshing(true);
    try {
      const next = await fetchLiveStatus(trainNumber);
      if (id !== requestId.current) return;
      setStatus(next);
      setError(null);
      setFailures(0);
    } catch (e) {
      if (id !== requestId.current) return;
      setError(e instanceof Error ? e.message : "Could not reach the live feed.");
      setFailures((f) => f + 1);
    } finally {
      if (id === requestId.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (search.train) {
      setNumber(search.train);
      setQuery(search.train);
    }
  }, [search.train]);

  // Initial + on-query load
  useEffect(() => {
    if (!query || query.length !== 5) {
      setStatus(null);
      setError(null);
      return;
    }
    setStatus(null);
    setError(null);
    void load(query);
  }, [query, load]);

  // Auto polling
  useEffect(() => {
    if (paused || !query || query.length !== 5) return;
    const timer = setInterval(() => void load(query), POLL_MS);
    return () => clearInterval(timer);
  }, [paused, query, load]);

  // Ticking clock for the "updated x ago" label
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const stops = status?.stops ?? [];
  const isTracking = Boolean(query && query.length === 5);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="font-display text-3xl font-bold">Live running status</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Station-by-station progress with delays and platform numbers, refreshed automatically
          every 30 seconds.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (number.length === 5) setQuery(number);
          }}
          className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-rail"
        >
          <Label htmlFor="train">Train number</Label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <Input
              id="train"
              inputMode="numeric"
              maxLength={5}
              placeholder="e.g. 12951"
              value={number}
              onChange={(e) => setNumber(e.target.value.replace(/\D/g, ""))}
              aria-describedby="train-help"
              className="h-12 font-mono text-lg tracking-widest placeholder:text-muted-foreground/50 placeholder:font-sans placeholder:text-sm placeholder:tracking-normal"
            />
            <Button
              type="submit"
              size="lg"
              className="h-12 sm:px-10"
              disabled={number.length !== 5}
            >
              <Radio className="size-4" aria-hidden="true" /> Track
            </Button>
          </div>
          <p id="train-help" className="mt-2 text-xs text-muted-foreground">
            Enter any 5-digit Indian Railways train number to track live running status.
          </p>
        </form>

        {!isTracking ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-12 text-center shadow-sm">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Radio className="size-6 animate-pulse" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold">Track Any Train Live</h2>
            <p className="mt-1.5 text-sm text-muted-foreground max-w-md mx-auto">
              Enter a 5-digit train number above to track real-time station arrival times, current
              location, expected delays, and platform numbers.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs text-muted-foreground">Quick test:</span>
              {[
                { num: "12951", label: "12951 Mumbai Rajdhani" },
                { num: "22436", label: "22436 Vande Bharat" },
                { num: "12002", label: "12002 Shatabdi" },
              ].map((t) => (
                <button
                  key={t.num}
                  type="button"
                  onClick={() => {
                    setNumber(t.num);
                    setQuery(t.num);
                  }}
                  className="rounded-lg border border-border bg-secondary/50 px-2.5 py-1 text-xs font-mono text-foreground transition-colors hover:bg-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-secondary/40 px-4 py-3">
              <span
                aria-hidden="true"
                className={`size-2.5 rounded-full ${
                  error
                    ? "bg-destructive"
                    : paused
                      ? "bg-muted-foreground"
                      : "bg-success animate-pulse"
                }`}
              />
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {status
                  ? `Updated ${relativeTime(status.fetchedAt, now)}`
                  : refreshing
                    ? "Fetching live status…"
                    : "No live data yet"}
                {paused ? " · auto-refresh paused" : ""}
              </p>
              <div className="ml-auto flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => setPaused((p) => !p)}
                  aria-pressed={paused}
                  aria-label={paused ? "Resume auto refresh" : "Pause auto refresh"}
                >
                  {paused ? (
                    <Play className="size-4" aria-hidden="true" />
                  ) : (
                    <Pause className="size-4" aria-hidden="true" />
                  )}
                  {paused ? "Resume" : "Pause"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => void load(query)}
                  disabled={refreshing}
                  aria-label="Refresh live status now"
                >
                  <RefreshCw
                    className={`size-4 ${refreshing ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  Refresh
                </Button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  {error}
                  {status
                    ? " Showing the last successful update."
                    : " Nothing to show yet — try again in a moment."}
                  {failures > 1 ? ` (${failures} failed attempts)` : ""}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="ml-auto min-h-11"
                  onClick={() => void load(query)}
                >
                  Try again
                </Button>
              </div>
            )}

            <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-rail">
              {refreshing && !status ? (
                <div className="space-y-4" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex gap-4">
                      <Skeleton className="size-4 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-3 w-1/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : status ? (
                <>
                  <p className="text-sm text-muted-foreground" aria-live="polite">
                    Train <span className="font-mono font-semibold text-foreground">{query}</span> —
                    crossed {status.crossed} of {stops.length} stations ·{" "}
                    {status.delayMins === 0 ? (
                      <span className="text-success">running on time</span>
                    ) : (
                      <span className="text-warning-foreground">
                        delayed {status.delayMins} min
                      </span>
                    )}
                  </p>
                  <ol className="mt-5 space-y-0">
                    {stops.map((s, i) => (
                      <li key={s.code} className="relative flex gap-4 pb-7 last:pb-0">
                        <span className="sr-only">{s.passed ? "Departed" : "Upcoming"}</span>
                        {i < stops.length - 1 && (
                          <span
                            aria-hidden="true"
                            className={`absolute left-[7px] top-4 h-full w-0.5 ${s.passed ? "bg-success" : "bg-border"}`}
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className={`relative z-10 mt-1 size-4 shrink-0 rounded-full border-2 ${
                            s.passed ? "border-success bg-success" : "border-border bg-card"
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <p className="font-medium">{s.name}</p>
                            <span className="font-mono text-xs text-muted-foreground">
                              {s.code}
                            </span>
                            <span className="ml-auto font-mono text-sm">{s.actual}</span>
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Sch {s.scheduled} · PF {s.platform} ·{" "}
                            {s.delay === 0 ? (
                              <span className="text-success">On time</span>
                            ) : (
                              <span className="text-warning-foreground">Delayed {s.delay} min</span>
                            )}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </>
              ) : null}
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
