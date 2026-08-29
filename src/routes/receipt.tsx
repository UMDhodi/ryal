import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Loader2,
  CheckCircle2,
  Download,
  ReceiptIndianRupee,
  RotateCcw,
  ShieldCheck,
  TrainFront,
  XCircle,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaymentIcon } from "@/components/payment-icons";
import {
  cancelBooking,
  getBooking,
  retryRefund,
  settleRefund,
  useBookings,
  type Booking,
} from "@/lib/booking-store";
import { downloadTicketPdf } from "@/lib/ticket-pdf";
import { formatRupees, paymentMethod } from "@/lib/wallet";
import { CLASS_LABELS, stationLabel, type ClassCode } from "@/lib/rail-data";
import { TicketPrintModal } from "@/components/ticket-print-modal";
import { TicketQrCard } from "@/components/ticket-qr-card";
import { RequireAuth } from "@/components/require-auth";

export const Route = createFileRoute("/receipt")({
  validateSearch: (search: Record<string, unknown>) => ({
    pnr: search["pnr"] == null ? "" : String(search["pnr"]),
  }),
  head: () => ({
    meta: [
      { title: "Payment Receipt — Order Summary | Rayl" },
      {
        name: "description",
        content:
          "View your Rayl order receipt: payment method used, wallet amount deducted and card or UPI payment status.",
      },
      { property: "og:title", content: "Payment Receipt | Rayl" },
      {
        property: "og:description",
        content: "Order receipt with payment method, wallet deduction and payment status.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth
      title="Sign in to View Receipts"
      description="Sign in to view your official payment receipts, cancel bookings, and receive instant wallet refunds."
    >
      <ReceiptPage />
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

function ReceiptPage() {
  const { pnr } = Route.useSearch();
  const [query, setQuery] = useState(pnr);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [notFound, setNotFound] = useState(false);
  const { bookings, ready, refresh } = useBookings();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelNote, setCancelNote] = useState("");
  const [working, setWorking] = useState(false);

  useEffect(() => {
    setQuery(pnr);
    if (!pnr) {
      setBooking(null);
      setNotFound(false);
      return;
    }
    const found = getBooking(pnr);
    setBooking(found ?? null);
    setNotFound(!found);
  }, [pnr]);

  const method = paymentMethod(booking?.paidWith ?? "");
  const isWallet = booking?.paidWith === "wallet";
  const cancelled = booking?.status === "cancelled";
  const refundStatus = booking?.refundStatus;
  const refundSettled = refundStatus === "completed";

  /** Simulates the payment rail settling a queued refund. */
  const runRefund = (target: string) => {
    setWorking(true);
    window.setTimeout(() => {
      const next = settleRefund(target);
      if (next) {
        setBooking(next);
        setCancelNote(
          `Refund completed. ${formatRupees(next.refundAmount ?? next.total)} credited to your Rayl wallet (refund ${next.refundRef}).`,
        );
        refresh();
      }
      setWorking(false);
    }, 1800);
  };

  const doCancel = () => {
    // Guarded so a double click (or a second tab) cannot refund twice.
    if (!booking || working || booking.status === "cancelled") return;
    const next = cancelBooking(booking.pnr);
    if (!next) {
      setBooking(getBooking(booking.pnr) ?? booking);
      setConfirmCancel(false);
      return;
    }
    setBooking(next);
    setConfirmCancel(false);
    setCancelNote("");
    refresh();
    runRefund(next.pnr);
  };

  const doRetry = () => {
    if (!booking || working) return;
    const next = retryRefund(booking.pnr);
    if (!next) return;
    setBooking(next);
    refresh();
    runRefund(next.pnr);
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-3xl px-4 py-10">
        <header>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Order receipt</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Confirms the payment rail used, the wallet amount deducted and the card / UPI status for
            your booking.
          </p>
        </header>

        <form
          className="mt-6 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const found = getBooking(query.trim());
            setBooking(found ?? null);
            setNotFound(!found);
          }}
        >
          <div className="min-w-56 flex-1 space-y-1.5">
            <Label htmlFor="receipt-pnr">Look up by PNR</Label>
            <Input
              id="receipt-pnr"
              inputMode="numeric"
              value={query}
              onChange={(e) => setQuery(e.target.value.replace(/\D/g, "").slice(0, 10))}
              placeholder="10-digit PNR"
              className="font-mono"
            />
          </div>
          <Button type="submit" className="min-h-11">
            View receipt
          </Button>
        </form>

        {notFound && (
          <p className="mt-4 text-sm text-destructive" role="alert">
            No receipt stored on this device for that PNR. Receipts are saved locally when you
            complete a demo booking.
          </p>
        )}

        {booking && method && (
          <section
            className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-rail"
            aria-label={`Receipt for PNR ${booking.pnr}`}
          >
            <div className="flex flex-wrap items-center gap-3 border-b border-border pb-5">
              <ReceiptIndianRupee className="size-6 text-primary" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold">
                  {cancelled
                    ? "Booking cancelled · payment refunded"
                    : `Payment ${isWallet ? "captured" : "successful"}`}
                </p>
                <p className="text-xs text-muted-foreground">
                  PNR {booking.pnr} ·{" "}
                  {booking.paymentRef ?? `RS${booking.bookedAt.toString().slice(-10)}`} ·{" "}
                  {new Date(booking.bookedAt).toLocaleString("en-IN")}
                </p>
              </div>
              {cancelled ? (
                <Badge
                  className={`ml-auto ${
                    refundSettled
                      ? "bg-destructive/15 text-destructive"
                      : refundStatus === "failed"
                        ? "bg-destructive text-destructive-foreground"
                        : "bg-warning/15 text-warning"
                  }`}
                >
                  {refundSettled ? (
                    <XCircle className="size-3.5" aria-hidden="true" />
                  ) : refundStatus === "failed" ? (
                    <AlertTriangle className="size-3.5" aria-hidden="true" />
                  ) : (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  )}
                  {refundSettled
                    ? "Refunded"
                    : refundStatus === "failed"
                      ? "Refund failed"
                      : "Refund pending"}
                </Badge>
              ) : (
                <Badge className="ml-auto bg-success/15 text-success">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  {booking.paymentStatus === "authorised" ? "Authorised & captured" : "Captured"}
                </Badge>
              )}
            </div>

            <div className="mt-5 flex items-center gap-3 rounded-xl border border-border bg-secondary/40 p-4">
              <PaymentIcon id={method.id} className="size-10" />
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  {cancelled
                    ? `Cancelled · paid with ${method.label}`
                    : `Paid with ${method.label}`}
                </p>
                <p className="text-xs text-muted-foreground">
                  {cancelled
                    ? refundSettled
                      ? `${formatRupees(booking.refundAmount ?? booking.total)} credited back to your Rayl wallet on ${new Date(booking.refundedAt ?? booking.cancelledAt ?? Date.now()).toLocaleString("en-IN")} · refund ${booking.refundRef ?? "—"}`
                      : `Refund ${booking.refundRef ?? "—"} of ${formatRupees(booking.refundAmount ?? booking.total)} is ${refundStatus === "failed" ? "stuck — retry below" : "being processed"}`
                    : isWallet
                      ? `${formatRupees(booking.walletDebit ?? booking.total)} deducted from your Rayl wallet · balance now ${formatRupees(booking.walletBalanceAfter ?? 0)}`
                      : `${method.group === "card" ? "Card" : "UPI"} payment of ${formatRupees(booking.total)} completed instantly`}
                </p>
              </div>
            </div>

            {cancelled && (
              <div
                className="mt-4 rounded-xl border border-border p-4"
                aria-label="Refund progress"
                aria-live="polite"
              >
                <p className="text-sm font-semibold">Refund progress</p>
                <ol className="mt-3 grid gap-2 sm:grid-cols-3">
                  {(
                    [
                      { key: "requested", label: "Cancellation requested", done: true },
                      {
                        key: "pending",
                        label: refundStatus === "failed" ? "Refund failed" : "Refund processing",
                        done: refundSettled,
                        failed: refundStatus === "failed",
                      },
                      { key: "done", label: "Credited to wallet", done: refundSettled },
                    ] as const
                  ).map((s) => (
                    <li
                      key={s.key}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                        "failed" in s && s.failed
                          ? "border-destructive/50 text-destructive"
                          : s.done
                            ? "border-success/40 text-success"
                            : "border-border text-muted-foreground"
                      }`}
                    >
                      {"failed" in s && s.failed ? (
                        <AlertTriangle className="size-4" aria-hidden="true" />
                      ) : s.done ? (
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                      ) : (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      )}
                      {s.label}
                    </li>
                  ))}
                </ol>
                {refundStatus === "failed" && (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <p className="text-sm text-destructive">
                      {booking.refundError ?? "The refund could not be processed."}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11"
                      onClick={doRetry}
                      disabled={working}
                    >
                      <RotateCcw className="size-4" aria-hidden="true" /> Retry refund
                    </Button>
                  </div>
                )}
              </div>
            )}

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border p-4 text-sm">
                <p className="font-semibold">
                  {booking.trainNumber} · {booking.trainName}
                </p>
                <p className="mt-1 text-muted-foreground">
                  {stationLabel(booking.from)} {booking.departure} → {stationLabel(booking.to)}{" "}
                  {booking.arrival}
                </p>
                <p className="mt-1 text-muted-foreground">
                  {new Date(booking.date).toDateString()} ·{" "}
                  {CLASS_LABELS[booking.cls as ClassCode] ?? booking.cls} · {booking.quota}
                </p>
              </div>
              <div className="space-y-2 rounded-xl border border-border p-4">
                <Row
                  label={`Base fare × ${booking.passengers.length}`}
                  value={formatRupees(booking.fare * booking.passengers.length)}
                />
                <Row label="Convenience fee" value={formatRupees(booking.convenience)} />
                {isWallet ? (
                  <Row
                    label="Wallet deducted"
                    value={`− ${formatRupees(booking.walletDebit ?? booking.total)}`}
                  />
                ) : (
                  <Row label={`${method.label} charged`} value={formatRupees(booking.total)} />
                )}
                {cancelled && (
                  <Row
                    label="Refund to wallet"
                    value={`+ ${formatRupees(booking.refundAmount ?? booking.total)}`}
                  />
                )}
                <div className="border-t border-border pt-2">
                  <Row
                    label={cancelled ? "Net charged" : "Total paid"}
                    value={formatRupees(
                      cancelled
                        ? Math.max(0, booking.total - (booking.refundAmount ?? booking.total))
                        : booking.total,
                    )}
                    strong
                  />
                </div>
              </div>
            </div>

            <ul className="mt-5 divide-y divide-border rounded-xl border border-border">
              {booking.passengers.map((p, i) => (
                <li key={i} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <span className="font-medium">{p.name}</span>
                  <span className="text-muted-foreground">
                    {p.age} · {p.gender}
                  </span>
                  <Badge variant="secondary" className="ml-auto font-mono">
                    {p.coach} / {p.seat}
                  </Badge>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-wrap gap-3">
              <TicketPrintModal
                booking={booking}
                trigger={
                  <Button type="button" className="min-h-11 gap-1.5">
                    <Download className="size-4" aria-hidden="true" /> Print / Download PDF ticket
                  </Button>
                }
              />
              <Button asChild variant="outline" className="min-h-11">
                <Link to="/booking-details" search={{ pnr: booking.pnr }}>
                  Booking details <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="ghost" className="min-h-11">
                <Link to="/booking" search={{ pnr: booking.pnr }}>
                  Track status
                </Link>
              </Button>
              <Button asChild variant="ghost" className="min-h-11">
                <Link to="/wallet">Open wallet</Link>
              </Button>
              {!cancelled && !confirmCancel && (
                <Button
                  type="button"
                  variant="destructive"
                  className="min-h-11"
                  onClick={() => setConfirmCancel(true)}
                  disabled={working}
                >
                  <XCircle className="size-4" aria-hidden="true" /> Cancel booking
                </Button>
              )}
            </div>

            <div className="mt-6">
              <TicketQrCard booking={booking} />
            </div>

            {confirmCancel && !cancelled && (
              <div
                className="mt-4 rounded-xl border border-destructive/50 bg-destructive/5 p-4"
                role="alertdialog"
                aria-labelledby="cancel-title"
              >
                <h3 id="cancel-title" className="text-sm font-semibold">
                  Cancel PNR {booking.pnr}?
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatRupees(booking.total)} will be refunded to your Rayl wallet and logged in
                  your transaction history. This cannot be undone.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="destructive"
                    className="min-h-11"
                    onClick={doCancel}
                    disabled={working}
                    aria-busy={working}
                  >
                    {working ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <RotateCcw className="size-4" aria-hidden="true" />
                    )}
                    {working ? "Processing…" : `Cancel & refund ${formatRupees(booking.total)}`}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    onClick={() => setConfirmCancel(false)}
                    disabled={working}
                  >
                    Keep booking
                  </Button>
                </div>
              </div>
            )}

            {cancelNote && (
              <p className="mt-4 text-sm text-success" role="status">
                {cancelNote}{" "}
                <Link to="/wallet" className="underline">
                  View wallet
                </Link>
              </p>
            )}

            <p className="mt-4 inline-flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-4" aria-hidden="true" /> Demo receipt — no real money was
              charged and no seat was reserved.
            </p>
          </section>
        )}

        {ready && bookings.length > 0 && (
          <section className="mt-8" aria-label="Recent receipts on this device">
            <h2 className="font-display text-lg font-semibold">Recent receipts</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {bookings.slice(0, 6).map((b) => (
                <li key={b.pnr}>
                  <Link
                    to="/receipt"
                    search={{ pnr: b.pnr }}
                    className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card p-3 text-sm hover:bg-secondary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <PaymentIcon id={b.paidWith ?? "upi"} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {b.trainNumber} · {b.trainName}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        PNR {b.pnr} · {formatRupees(b.total)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {ready && bookings.length === 0 && !booking && (
          <p className="mt-8 inline-flex items-center gap-2 text-sm text-muted-foreground">
            <TrainFront className="size-4" aria-hidden="true" /> No bookings yet —{" "}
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
            to create your first receipt.
          </p>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
