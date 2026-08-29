import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Clock3,
  Download,
  Printer,
  ReceiptIndianRupee,
  Search,
  Ticket,
  TrainFront,
  XCircle,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bookingTimeline, useBookings } from "@/lib/booking-store";
import { ShareBookingCard } from "@/components/share-booking";
import { CancelBookingDialog } from "@/components/cancel-booking-dialog";
import { TicketPrintModal } from "@/components/ticket-print-modal";
import { TicketQrCard } from "@/components/ticket-qr-card";
import { CLASS_LABELS, stationLabel, type ClassCode } from "@/lib/rail-data";
import { formatRupees } from "@/lib/wallet";
import { RequireAuth } from "@/components/require-auth";

type BookingSearch = { pnr: string };

export const Route = createFileRoute("/booking")({
  validateSearch: (search: Record<string, unknown>): BookingSearch => ({
    // Numeric-looking search params arrive as numbers, so coerce to a string.
    pnr: search["pnr"] == null ? "" : String(search["pnr"]),
  }),
  head: () => ({
    meta: [
      { title: "Booking Status & Journey Timeline | Rayl" },
      {
        name: "description",
        content:
          "Track your Rayl booking step by step — payment, ticket issue, chart preparation and boarding — with instant cancellation and printable QR e-tickets.",
      },
      { property: "og:title", content: "Booking Status & Journey | Rayl" },
      {
        property: "og:description",
        content:
          "Step-by-step booking timeline with quick PNR lookup, cancellation and e-ticket printing.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth
      title="Sign in to View Bookings"
      description="Sign in to track your booked train tickets, view journey timelines, and download PDF tickets."
    >
      <BookingStatusPage />
    </RequireAuth>
  ),
});

function BookingStatusPage() {
  const { pnr } = Route.useSearch();
  const navigate = useNavigate();
  const { bookings, ready, refresh } = useBookings();
  const [query, setQuery] = useState(pnr);

  const booking = useMemo(() => bookings.find((b) => b.pnr === pnr), [bookings, pnr]);
  const steps = useMemo(() => (booking ? bookingTimeline(booking) : []), [booking]);
  const isCancelled = booking?.status === "cancelled";

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-3xl px-4 py-10">
        <header>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Booking status</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Follow your journey from payment to arrival, print animated e-tickets with QR codes, and
            manage cancellations anytime.
          </p>
        </header>

        <form
          className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4 shadow-rail"
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ to: "/booking", search: { pnr: query.trim() } });
          }}
        >
          <div className="min-w-52 flex-1 space-y-1.5">
            <Label htmlFor="pnr-lookup">Quick PNR lookup</Label>
            <Input
              id="pnr-lookup"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit PNR"
              value={query}
              onChange={(e) => setQuery(e.target.value.replace(/\D/g, ""))}
              className="h-12 font-mono"
            />
          </div>
          <Button type="submit" className="h-12 min-h-11 px-6">
            <Search className="size-4" aria-hidden="true" /> Track
          </Button>
          <Button asChild type="button" variant="outline" className="h-12 min-h-11">
            <Link to="/pnr">Full PNR status</Link>
          </Button>
        </form>

        <div aria-live="polite">
          {!pnr && (
            <p className="mt-6 text-sm text-muted-foreground">
              Enter a PNR above, or pick one of your recent bookings below.
            </p>
          )}

          {pnr && ready && !booking && (
            <div className="mt-6 rounded-2xl border border-border bg-card p-6 text-center shadow-rail">
              <Ticket className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
              <h2 className="mt-3 font-display text-lg font-semibold">
                No booking stored for {pnr}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Timelines are available for journeys booked on this device. You can still check the
                chart and coach details on the PNR page.
              </p>
              <Button asChild className="mt-4 min-h-11">
                <Link to="/pnr">Check PNR status</Link>
              </Button>
            </div>
          )}

          {booking && (
            <>
              <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-rail">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-lg font-semibold">PNR {booking.pnr}</p>
                      {isCancelled ? (
                        <Badge className="bg-destructive/15 text-destructive gap-1">
                          <XCircle className="size-3" /> Cancelled · Refunded
                        </Badge>
                      ) : (
                        <Badge className="bg-success/15 text-success gap-1">
                          <CheckCircle2 className="size-3" /> Confirmed
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {booking.trainNumber} · {booking.trainName}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {stationLabel(booking.from)} {booking.departure} → {stationLabel(booking.to)}{" "}
                      {booking.arrival} · {new Date(booking.date).toDateString()}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Badge variant="secondary">
                      {CLASS_LABELS[booking.cls as ClassCode] ?? booking.cls} · {booking.quota}
                    </Badge>
                    <div className="flex flex-wrap gap-2">
                      <TicketPrintModal
                        booking={booking}
                        trigger={
                          <Button type="button" variant="default" className="min-h-11 gap-1.5">
                            <Printer className="size-4" aria-hidden="true" /> Print / PDF Ticket
                          </Button>
                        }
                      />
                      {!isCancelled && (
                        <CancelBookingDialog
                          booking={booking}
                          onCancelled={() => refresh()}
                          trigger={
                            <Button
                              type="button"
                              variant="destructive"
                              className="min-h-11 gap-1.5"
                            >
                              <XCircle className="size-4" aria-hidden="true" /> Cancel Ticket
                            </Button>
                          }
                        />
                      )}
                    </div>
                  </div>
                </div>

                {isCancelled && (
                  <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
                    <div className="flex items-center gap-2 font-semibold text-destructive">
                      <AlertTriangle className="size-4" />
                      <span>Ticket Cancelled</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      This journey was cancelled on{" "}
                      {new Date(booking.cancelledAt ?? Date.now()).toLocaleString("en-IN")}. A
                      refund of {formatRupees(booking.refundAmount ?? booking.total)} was credited
                      to your Rayl Wallet (Ref: {booking.refundRef ?? "RF-AUTO"}).
                    </p>
                    <div className="mt-3 flex gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link to="/wallet">View Wallet Balance</Link>
                      </Button>
                      <Button asChild variant="ghost" size="sm">
                        <Link to="/receipt" search={{ pnr: booking.pnr }}>
                          <ReceiptIndianRupee className="size-3.5 mr-1" /> Cancellation Receipt
                        </Link>
                      </Button>
                    </div>
                  </div>
                )}

                {/* Timeline */}
                <ol className="mt-6 space-y-0" aria-label="Booking timeline">
                  {steps.map((s, i) => (
                    <li key={s.title} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        {s.state === "done" ? (
                          <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
                        ) : s.state === "current" ? (
                          <Clock3 className="size-5 text-accent" aria-hidden="true" />
                        ) : (
                          <Circle className="size-5 text-muted-foreground" aria-hidden="true" />
                        )}
                        {i < steps.length - 1 && (
                          <span
                            className={`w-px flex-1 ${s.state === "done" ? "bg-success/50" : "bg-border"}`}
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="pb-6">
                        <p className="text-sm font-semibold">
                          {s.title}
                          {s.state === "current" && (
                            <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent-foreground">
                              Next up
                            </span>
                          )}
                        </p>
                        <p className="text-sm text-muted-foreground">{s.detail}</p>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                          {new Date(s.at).toLocaleString()}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                <h3 className="font-display text-base font-semibold">Passengers</h3>
                <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
                  {booking.passengers.map((p, i) => (
                    <li key={i} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                      <span className="flex size-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
                        {i + 1}
                      </span>
                      <span className="font-medium">{p.name}</span>
                      <span className="text-muted-foreground">
                        {p.age} · {p.gender} · {p.berth}
                      </span>
                      <span className="ml-auto font-mono text-xs">
                        Coach {p.coach} / Seat {p.seat}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Scannable Ticket QR Card */}
              <div className="mt-6">
                <TicketQrCard booking={booking} />
              </div>

              <div className="mt-6">
                <ShareBookingCard booking={booking} />
              </div>
            </>
          )}
        </div>

        {ready && bookings.length > 0 && (
          <section className="mt-8" aria-labelledby="recent-bookings">
            <h2 id="recent-bookings" className="text-sm font-semibold">
              Recent bookings on this device
            </h2>
            <ul className="mt-2 space-y-2">
              {bookings.map((b) => (
                <li key={b.pnr}>
                  <Link
                    to="/booking"
                    search={{ pnr: b.pnr }}
                    className="flex min-h-11 flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover:bg-secondary/50"
                  >
                    <div className="flex items-center gap-3">
                      <TrainFront className="size-4 text-muted-foreground" aria-hidden="true" />
                      <span className="font-mono font-medium">{b.pnr}</span>
                      <span className="text-muted-foreground">
                        {b.from} → {b.to} · {b.date}
                      </span>
                    </div>
                    {b.status === "cancelled" ? (
                      <Badge variant="destructive" className="text-[10px] uppercase">
                        Cancelled
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] text-success">
                        Confirmed
                      </Badge>
                    )}
                  </Link>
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
