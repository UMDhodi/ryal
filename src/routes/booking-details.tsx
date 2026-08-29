import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock3,
  Download,
  Printer,
  ReceiptIndianRupee,
  ShieldCheck,
  Ticket,
  TrainFront,
  Users,
  XCircle,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaymentIcon } from "@/components/payment-icons";
import { bookingTimeline, useBookings, type Booking } from "@/lib/booking-store";
import { downloadTicketPdf } from "@/lib/ticket-pdf";
import { formatRupees, paymentMethod } from "@/lib/wallet";
import { CLASS_LABELS, stationLabel, type ClassCode } from "@/lib/rail-data";
import { CancelBookingDialog } from "@/components/cancel-booking-dialog";
import { TicketPrintModal } from "@/components/ticket-print-modal";
import { TicketQrCard } from "@/components/ticket-qr-card";
import { RequireAuth } from "@/components/require-auth";

export const Route = createFileRoute("/booking-details")({
  validateSearch: (search: Record<string, unknown>) => ({
    pnr: search["pnr"] == null ? "" : String(search["pnr"]),
  }),
  head: () => ({
    meta: [
      { title: "Booking Details" },
      {
        name: "description",
        content:
          "Full Rayl booking details: passenger list with coach and berth, itemised fare breakdown and a complete status timeline including cancellation and refund history.",
      },
      { property: "og:title", content: "Booking Details | Rayl" },
      {
        property: "og:description",
        content: "Passenger list, fare breakdown and full status timeline with refund history.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth
      title="Sign in for Booking Details"
      description="Sign in to view your complete journey itinerary, coach and seat allocation, and fare breakdown."
    >
      <BookingDetailsPage />
    </RequireAuth>
  ),
});

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? "text-base font-semibold" : "text-sm"}`}>
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}

function RefundBadge({ booking }: { booking: Booking }) {
  if (booking.status !== "cancelled") {
    return (
      <Badge className="bg-success/15 text-success">
        <CheckCircle2 className="size-3.5" aria-hidden="true" /> Confirmed
      </Badge>
    );
  }
  if (booking.refundStatus === "completed") {
    return <Badge className="bg-destructive/15 text-destructive">Cancelled · refunded</Badge>;
  }
  if (booking.refundStatus === "failed") {
    return (
      <Badge className="bg-destructive text-destructive-foreground">
        <AlertTriangle className="size-3.5" aria-hidden="true" /> Refund failed
      </Badge>
    );
  }
  return <Badge className="bg-warning/15 text-warning">Cancelled · refund pending</Badge>;
}

function BookingDetailsPage() {
  const { pnr } = Route.useSearch();
  const navigate = useNavigate();
  const { bookings, ready, refresh } = useBookings();
  const [query, setQuery] = useState(pnr);

  const booking = useMemo(() => bookings.find((b) => b.pnr === pnr), [bookings, pnr]);
  const steps = useMemo(() => (booking ? bookingTimeline(booking) : []), [booking]);
  const method = paymentMethod(booking?.paidWith ?? "");
  const isCancelled = booking?.status === "cancelled";

  const baseTotal = booking ? booking.fare * booking.passengers.length : 0;

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-4xl px-4 py-10">
        <header>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Booking details</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Everything about this journey — passengers, itemised fare and the complete status,
            cancellation and refund history.
          </p>
        </header>

        <form
          className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4 shadow-rail"
          onSubmit={(e) => {
            e.preventDefault();
            void navigate({ to: "/booking-details", search: { pnr: query.trim() } });
          }}
        >
          <div className="min-w-52 flex-1 space-y-1.5">
            <Label htmlFor="details-pnr">Open a PNR</Label>
            <Input
              id="details-pnr"
              inputMode="numeric"
              className="font-mono"
              placeholder="10-digit PNR"
              value={query}
              onChange={(e) => setQuery(e.target.value.replace(/\D/g, "").slice(0, 10))}
            />
          </div>
          <Button type="submit" className="min-h-11">
            View details
          </Button>
        </form>

        {ready && pnr && !booking && (
          <p className="mt-4 text-sm text-destructive" role="alert">
            No booking stored on this device for PNR {pnr}.
          </p>
        )}

        {booking && (
          <div className="mt-6 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
            <section
              className="rounded-2xl border border-border bg-card p-6 shadow-rail"
              aria-label="Journey and passengers"
            >
              <div className="flex flex-wrap items-start gap-3">
                <TrainFront className="size-6 text-primary" aria-hidden="true" />
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-semibold">
                    {booking.trainNumber} · {booking.trainName}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    PNR {booking.pnr} · booked {new Date(booking.bookedAt).toLocaleString("en-IN")}
                  </p>
                </div>
                <span className="ml-auto">
                  <RefundBadge booking={booking} />
                </span>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                {[
                  { k: "From", v: `${stationLabel(booking.from)} · ${booking.departure}` },
                  { k: "To", v: `${stationLabel(booking.to)} · ${booking.arrival}` },
                  { k: "Date", v: new Date(booking.date).toDateString() },
                  {
                    k: "Class / quota",
                    v: `${CLASS_LABELS[booking.cls as ClassCode] ?? booking.cls} · ${booking.quota}`,
                  },
                ].map((item) => (
                  <div key={item.k} className="rounded-xl border border-border p-3">
                    <dt className="text-xs text-muted-foreground">{item.k}</dt>
                    <dd className="mt-0.5 font-medium">{item.v}</dd>
                  </div>
                ))}
              </dl>

              <h3 className="mt-6 inline-flex items-center gap-2 font-display text-base font-semibold">
                <Users className="size-4" aria-hidden="true" /> Passengers (
                {booking.passengers.length})
              </h3>
              <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
                {booking.passengers.map((p, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                    <span className="font-medium">{p.name}</span>
                    <span className="text-muted-foreground">
                      {p.age} · {p.gender} · {p.berth}
                    </span>
                    <Badge variant="secondary" className="ml-auto font-mono">
                      {p.coach} / {p.seat}
                    </Badge>
                  </li>
                ))}
              </ul>

              <h3 className="mt-6 font-display text-base font-semibold">Status timeline</h3>
              <ol className="mt-3 space-y-4" aria-label="Booking status timeline">
                {steps.map((s, i) => (
                  <li key={`${s.title}-${i}`} className="flex gap-3">
                    <span className="mt-0.5">
                      {s.state === "done" ? (
                        <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
                      ) : s.state === "current" ? (
                        <Clock3 className="size-5 text-primary" aria-hidden="true" />
                      ) : (
                        <Circle className="size-5 text-muted-foreground" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{s.title}</p>
                      <p className="text-xs text-muted-foreground">{s.detail}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(s.at).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              {booking.history && booking.history.length > 0 && (
                <>
                  <h3 className="mt-6 font-display text-base font-semibold">
                    Cancellation & refund history
                  </h3>
                  <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
                    {[...booking.history]
                      .sort((a, b) => b.at - a.at)
                      .map((e, i) => (
                        <li key={i} className="px-4 py-3 text-sm">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{e.title}</span>
                            <Badge variant="secondary" className="capitalize">
                              {e.kind}
                            </Badge>
                            <span className="ml-auto text-xs text-muted-foreground">
                              {new Date(e.at).toLocaleString("en-IN")}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">{e.detail}</p>
                        </li>
                      ))}
                  </ul>
                </>
              )}
            </section>

            <aside className="space-y-4">
              <section
                className="rounded-2xl border border-border bg-card p-6 shadow-rail"
                aria-label="Fare breakdown"
              >
                <h2 className="font-display text-base font-semibold">Fare breakdown</h2>
                <div className="mt-3 space-y-2">
                  <Row label="Base fare per passenger" value={formatRupees(booking.fare)} />
                  <Row
                    label={`Passengers × ${booking.passengers.length}`}
                    value={formatRupees(baseTotal)}
                  />
                  <Row label="Convenience fee" value={formatRupees(booking.convenience)} />
                  {booking.status === "cancelled" && booking.refundStatus === "completed" && (
                    <Row
                      label="Refund to wallet"
                      value={`+ ${formatRupees(booking.refundAmount ?? booking.total)}`}
                    />
                  )}
                  <div className="border-t border-border pt-2">
                    <Row
                      label={
                        booking.status === "cancelled" && booking.refundStatus === "completed"
                          ? "Net charged"
                          : "Total paid"
                      }
                      value={formatRupees(
                        booking.status === "cancelled" && booking.refundStatus === "completed"
                          ? Math.max(0, booking.total - (booking.refundAmount ?? booking.total))
                          : booking.total,
                      )}
                      strong
                    />
                  </div>
                </div>
                {method && (
                  <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-secondary/40 p-3">
                    <PaymentIcon id={method.id} className="size-8" />
                    <p className="text-xs text-muted-foreground">
                      Paid with <span className="font-medium text-foreground">{method.label}</span>
                      {booking.paymentRef ? ` · ${booking.paymentRef}` : ""}
                    </p>
                  </div>
                )}
              </section>

              <TicketQrCard booking={booking} />

              <section className="space-y-2.5 rounded-2xl border border-border bg-card p-6 shadow-rail">
                <h2 className="font-display text-base font-semibold">Actions</h2>
                <TicketPrintModal
                  booking={booking}
                  trigger={
                    <Button type="button" className="min-h-11 w-full gap-2">
                      <Printer className="size-4" aria-hidden="true" /> Print / Download Ticket
                    </Button>
                  }
                />
                {!isCancelled && (
                  <CancelBookingDialog
                    booking={booking}
                    onCancelled={() => refresh()}
                    trigger={
                      <Button type="button" variant="destructive" className="min-h-11 w-full gap-2">
                        <XCircle className="size-4" aria-hidden="true" /> Cancel Booking & Refund
                      </Button>
                    }
                  />
                )}
                <Button asChild variant="outline" className="min-h-11 w-full">
                  <Link to="/receipt" search={{ pnr: booking.pnr }}>
                    <ReceiptIndianRupee className="size-4" aria-hidden="true" /> View Receipt
                  </Link>
                </Button>
                <Button asChild variant="ghost" className="min-h-11 w-full">
                  <Link to="/booking" search={{ pnr: booking.pnr }}>
                    Live booking status <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <p className="inline-flex items-center gap-2 pt-2 text-xs text-muted-foreground">
                  <ShieldCheck className="size-4" aria-hidden="true" /> Official e-Ticket format
                  with 2D QR Verification.
                </p>
              </section>
            </aside>
          </div>
        )}

        {ready && !pnr && bookings.length > 0 && (
          <section className="mt-8" aria-label="Your bookings">
            <h2 className="font-display text-lg font-semibold">Your bookings</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {bookings.slice(0, 8).map((b) => (
                <li key={b.pnr}>
                  <Link
                    to="/booking-details"
                    search={{ pnr: b.pnr }}
                    className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card p-3 text-sm hover:bg-secondary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <Ticket className="size-4 text-primary" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {b.trainNumber} · {b.trainName}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        PNR {b.pnr} · {formatRupees(b.total)}
                        {b.status === "cancelled" ? " · cancelled" : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {ready && bookings.length === 0 && (
          <p className="mt-8 text-sm text-muted-foreground">
            No bookings yet —{" "}
            <Link
              to="/trains"
              search={{
                from: "",
                to: "",
                date: new Date().toISOString().slice(0, 10),
                cls: "ALL",
                quota: "General",
              }}
              className="underline"
            >
              find a train
            </Link>{" "}
            to create one.
          </p>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
