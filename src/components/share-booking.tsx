import { useMemo, useState } from "react";
import { Check, Copy, MessageCircle, QrCode, Share2, TrainFront } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { bookingTimeline, type Booking } from "@/lib/booking-store";
import { CLASS_LABELS, stationLabel, type ClassCode } from "@/lib/rail-data";

function shareUrl(pnr: string) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}/booking?pnr=${pnr}`;
}

/**
 * PNR preview card with a shareable deep link to the booking timeline.
 * Uses the Web Share sheet when available and falls back to clipboard copy.
 */
export function ShareBookingCard({ booking }: { booking: Booking }) {
  const [copied, setCopied] = useState(false);
  const url = shareUrl(booking.pnr);
  const steps = useMemo(() => bookingTimeline(booking), [booking]);
  const current = steps.find((s) => s.state === "current") ?? steps[steps.length - 1];

  const summary = `Rayl PNR ${booking.pnr} · ${booking.trainNumber} ${booking.trainName} · ${stationLabel(
    booking.from,
  )} ${booking.departure} → ${stationLabel(booking.to)} ${booking.arrival} · ${new Date(
    booking.date,
  ).toDateString()}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked — the link is still visible below */
    }
  };

  const share = async () => {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: `Rayl PNR ${booking.pnr}`, text: summary, url });
        return;
      } catch {
        /* user dismissed the sheet */
      }
    }
    void copy();
  };

  return (
    <section
      className="rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-rail"
      aria-labelledby="share-booking-title"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Share2 className="size-4 text-accent" aria-hidden="true" />
        <h2 id="share-booking-title" className="font-display text-base font-semibold">
          Share this booking
        </h2>
      </div>

      {/* Preview card — this is what the recipient sees */}
      <article className="mt-4 overflow-hidden rounded-xl border border-dashed border-border bg-secondary/40">
        <div className="flex flex-wrap items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <TrainFront className="size-3.5" aria-hidden="true" /> Rayl e-ticket
            </p>
            <p className="mt-1 font-mono text-lg font-semibold">PNR {booking.pnr}</p>
            <p className="text-sm text-muted-foreground">
              {booking.trainNumber} · {booking.trainName}
            </p>
          </div>
          <Badge variant="secondary">
            {CLASS_LABELS[booking.cls as ClassCode] ?? booking.cls} · {booking.quota}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-4 border-t border-dashed border-border p-4 text-sm">
          <div>
            <p className="font-display text-xl font-bold">{booking.departure}</p>
            <p className="text-xs text-muted-foreground">{stationLabel(booking.from)}</p>
          </div>
          <div className="flex-1 min-w-16">
            <div className="rail-track w-full" aria-hidden="true" />
          </div>
          <div className="text-right">
            <p className="font-display text-xl font-bold">{booking.arrival}</p>
            <p className="text-xs text-muted-foreground">{stationLabel(booking.to)}</p>
          </div>
          <p className="w-full text-xs text-muted-foreground">
            {new Date(booking.date).toDateString()} · {booking.passengers.length} passenger
            {booking.passengers.length > 1 ? "s" : ""} · Status:{" "}
            {current?.title ?? "Booking placed"}
          </p>
        </div>
      </article>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="button" className="min-h-11" onClick={() => void share()}>
          <Share2 className="size-4" aria-hidden="true" /> Share timeline
        </Button>
        <Button type="button" variant="outline" className="min-h-11" onClick={() => void copy()}>
          {copied ? (
            <Check className="size-4 text-success" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          {copied ? "Link copied" : "Copy link"}
        </Button>
        <Button asChild variant="outline" className="min-h-11">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${summary}\n${url}`)}`}
            target="_blank"
            rel="noreferrer noopener"
          >
            <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp
          </a>
        </Button>
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <QrCode className="size-3.5" aria-hidden="true" /> QR code included in the PDF ticket
        </span>
      </div>

      <p className="mt-3 break-all rounded-lg bg-secondary/60 px-3 py-2 font-mono text-xs text-muted-foreground">
        {url}
      </p>
    </section>
  );
}
