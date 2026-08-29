import { useCallback, useEffect, useState } from "react";
import { creditWallet } from "@/lib/wallet";
import {
  saveBookingToFirebase,
  listBookingsFromFirebase,
  getBookingFromFirebase,
  getCurrentUserId,
  auth,
} from "@/lib/firebase";

export type BookedPassenger = {
  name: string;
  age: string;
  gender: string;
  berth: string;
  coach: string;
  seat: string;
};

export type Booking = {
  pnr: string;
  trainNumber: string;
  trainName: string;
  from: string;
  to: string;
  date: string;
  departure: string;
  arrival: string;
  cls: string;
  quota: string;
  passengers: BookedPassenger[];
  fare: number;
  convenience: number;
  total: number;
  bookedAt: number;
  /** Payment rail used at checkout (wallet, upi, gpay, visa, …). */
  paidWith?: string;
  /** Amount deducted from the Rayl wallet (0 for card/UPI rails). */
  walletDebit?: number;
  /** Wallet balance immediately after checkout. */
  walletBalanceAfter?: number;
  /** Demo payment reference shown on the receipt. */
  paymentRef?: string;
  /** Captured for wallet payments, authorised-and-captured for card/UPI demos. */
  paymentStatus?: "captured" | "authorised" | "refunded";
  /** Booking lifecycle state. */
  status?: "confirmed" | "cancelled";
  /** When the booking was cancelled. */
  cancelledAt?: number;
  /** Amount refunded to the wallet on cancellation. */
  refundAmount?: number;
  /** Demo refund reference shown on the receipt. */
  refundRef?: string;
  /** Real-time refund progress after a cancellation. */
  refundStatus?: "pending" | "completed" | "failed";
  /** When the refund settled into the wallet. */
  refundedAt?: number;
  /** Why the refund attempt failed (demo). */
  refundError?: string | undefined;
  /** Audit trail of cancellation / refund activity. */
  history?: BookingEvent[];
};

export type BookingEvent = {
  at: number;
  title: string;
  detail: string;
  kind: "booking" | "payment" | "cancel" | "refund";
};

export const BOOKINGS_KEY = "railsetu:bookings";

function readAll(): Booking[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(BOOKINGS_KEY);
    return raw ? (JSON.parse(raw) as Booking[]) : [];
  } catch {
    return [];
  }
}

export function saveBooking(booking: Booking) {
  try {
    const next = [booking, ...readAll().filter((b) => b.pnr !== booking.pnr)].slice(0, 30);
    window.localStorage.setItem(BOOKINGS_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable — booking still shown in-session */
  }

  // Asynchronously sync with Firebase Firestore
  saveBookingToFirebase(booking).catch((err) => {
    console.warn("Could not sync booking to Firestore:", err);
  });
}

export function getBooking(pnr: string): Booking | undefined {
  const local = readAll().find((b) => b.pnr === pnr);
  return local;
}

export async function fetchBookingAsync(pnr: string): Promise<Booking | undefined> {
  const local = getBooking(pnr);
  if (local) return local;
  const cloud = await getBookingFromFirebase(pnr);
  if (cloud) {
    saveBooking(cloud);
    return cloud;
  }
  return undefined;
}

function withEvent(booking: Booking, event: BookingEvent): Booking {
  return { ...booking, history: [...(booking.history ?? []), event] };
}

/**
 * Starts a cancellation. The refund is queued as `pending` — money only lands in
 * the wallet once {@link settleRefund} runs, so the UI can show live progress.
 */
export function cancelBooking(pnr: string): Booking | undefined {
  const booking = getBooking(pnr);
  if (!booking || booking.status === "cancelled") return undefined;
  const now = Date.now();
  const cancelled: Booking = withEvent(
    {
      ...booking,
      status: "cancelled",
      cancelledAt: now,
      refundAmount: booking.total,
      refundRef: `RF${now.toString().slice(-10)}`,
      refundStatus: "pending",
      refundError: undefined,
    },
    {
      at: now,
      title: "Cancellation requested",
      detail: `PNR ${booking.pnr} cancelled · refund of ₹${booking.total} initiated`,
      kind: "cancel",
    },
  );
  saveBooking(cancelled);
  return cancelled;
}

/**
 * Settles a pending refund into the Rayl wallet (demo behaviour — card /
 * UPI refunds also land in the wallet instantly).
 */
export function settleRefund(pnr: string): Booking | undefined {
  const booking = getBooking(pnr);
  if (!booking || booking.refundStatus !== "pending") return undefined;
  const amount = booking.refundAmount ?? booking.total;
  const now = Date.now();
  creditWallet(
    amount,
    `Refund for cancelled booking · PNR ${booking.pnr}`,
    booking.paidWith ?? "wallet",
  );
  const settled: Booking = withEvent(
    {
      ...booking,
      refundStatus: "completed",
      refundedAt: now,
      paymentStatus: "refunded",
      refundError: undefined,
    },
    {
      at: now,
      title: "Refund completed",
      detail: `₹${amount} credited to your Rayl wallet · ref ${booking.refundRef ?? "—"}`,
      kind: "refund",
    },
  );
  saveBooking(settled);
  return settled;
}

/** Marks a pending refund as failed so the user can retry it. */
export function failRefund(pnr: string, reason: string): Booking | undefined {
  const booking = getBooking(pnr);
  if (!booking || booking.refundStatus !== "pending") return undefined;
  const now = Date.now();
  const failed = withEvent(
    { ...booking, refundStatus: "failed" as const, refundError: reason },
    { at: now, title: "Refund failed", detail: reason, kind: "refund" },
  );
  saveBooking(failed);
  return failed;
}

/** Re-queues a failed refund. */
export function retryRefund(pnr: string): Booking | undefined {
  const booking = getBooking(pnr);
  if (!booking || booking.refundStatus !== "failed") return undefined;
  const now = Date.now();
  const retried = withEvent(
    { ...booking, refundStatus: "pending" as const, refundError: undefined },
    {
      at: now,
      title: "Refund retried",
      detail: "Refund re-submitted to the payment rail",
      kind: "refund",
    },
  );
  saveBooking(retried);
  return retried;
}

/** Hydration-safe access to bookings with Cloud Firestore sync. */
export function useBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [ready, setReady] = useState(false);

  const syncBookings = useCallback(async () => {
    const local = readAll();
    setBookings(local);
    setReady(true);

    try {
      const uid = await getCurrentUserId();
      if (uid) {
        const cloudBookings = await listBookingsFromFirebase(uid);
        if (cloudBookings.length > 0) {
          // Merge local and cloud, preferring newest by bookedAt
          const mergedMap = new Map<string, Booking>();
          local.forEach((b) => mergedMap.set(b.pnr, b));
          cloudBookings.forEach((b) => mergedMap.set(b.pnr, b));
          const merged = Array.from(mergedMap.values()).sort((a, b) => b.bookedAt - a.bookedAt);
          setBookings(merged);
          try {
            window.localStorage.setItem(BOOKINGS_KEY, JSON.stringify(merged));
          } catch {}
        }
      }
    } catch (e) {
      console.warn("Could not load cloud bookings:", e);
    }
  }, []);

  useEffect(() => {
    void syncBookings();

    if (auth) {
      const unsub = auth.onAuthStateChanged(() => {
        void syncBookings();
      });
      return () => {
        unsub();
      };
    }
    return undefined;
  }, [syncBookings]);

  const refresh = useCallback(() => syncBookings(), [syncBookings]);

  return { bookings, ready, refresh };
}

export type TimelineStep = {
  title: string;
  detail: string;
  at: number;
  state: "done" | "current" | "upcoming";
};

/** Derives the journey timeline for a booking against the current clock. */
export function bookingTimeline(booking: Booking, now = Date.now()): TimelineStep[] {
  const depParts = booking.departure.split(":");
  const depart = new Date(booking.date);
  depart.setHours(Number(depParts[0] ?? 0), Number(depParts[1] ?? 0), 0, 0);
  const departAt = depart.getTime();

  const arrParts = booking.arrival.split(":");
  const arrive = new Date(booking.date);
  arrive.setHours(Number(arrParts[0] ?? 0), Number(arrParts[1] ?? 0), 0, 0);
  let arriveAt = arrive.getTime();
  if (arriveAt <= departAt) arriveAt += 24 * 3600_000;

  const raw = [
    { title: "Booking placed", detail: "Request received by Rayl", at: booking.bookedAt },
    {
      title: "Payment confirmed",
      detail: `₹${booking.total} paid (demo checkout)`,
      at: booking.bookedAt + 60_000,
    },
    {
      title: "Ticket issued",
      detail: `PNR ${booking.pnr} generated`,
      at: booking.bookedAt + 120_000,
    },
    {
      title: "Chart preparation",
      detail: "Coach and berth finalised ~4 hours before departure",
      at: departAt - 4 * 3600_000,
    },
    {
      title: "Boarding",
      detail: `${booking.from} at ${booking.departure}`,
      at: departAt,
    },
    {
      title: "Journey complete",
      detail: `${booking.to} at ${booking.arrival}`,
      at: arriveAt,
    },
  ];

  if (booking.status === "cancelled") {
    const cancelledAt = booking.cancelledAt ?? Date.now();
    const amount = booking.refundAmount ?? booking.total;
    const refundStep: TimelineStep =
      booking.refundStatus === "completed"
        ? {
            title: "Refund completed",
            detail: `₹${amount} credited to your Rayl wallet`,
            at: booking.refundedAt ?? cancelledAt,
            state: "done",
          }
        : booking.refundStatus === "failed"
          ? {
              title: "Refund failed",
              detail:
                booking.refundError ?? "The refund could not be processed. Retry from the receipt.",
              at: cancelledAt,
              state: "current",
            }
          : {
              title: "Refund pending",
              detail: `₹${amount} on its way back to your Rayl wallet`,
              at: cancelledAt,
              state: "current",
            };
    return [
      ...raw.filter((s) => s.at <= cancelledAt).map((s) => ({ ...s, state: "done" as const })),
      {
        title: "Booking cancelled",
        detail: `PNR ${booking.pnr} cancelled · refund ${booking.refundRef ?? "—"}`,
        at: cancelledAt,
        state: "done" as const,
      },
      refundStep,
    ];
  }

  const currentIndex = raw.findIndex((s) => s.at > now);
  return raw.map((s, i) => ({
    ...s,
    state:
      currentIndex === -1
        ? "done"
        : i < currentIndex
          ? "done"
          : i === currentIndex
            ? "current"
            : "upcoming",
  }));
}
