import { useState } from "react";
import { CheckCircle2, Loader2, ReceiptIndianRupee, ShieldAlert, XCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cancelBooking, settleRefund, type Booking } from "@/lib/booking-store";
import { formatRupees } from "@/lib/wallet";
import { stationLabel } from "@/lib/rail-data";
import { toast } from "sonner";

interface CancelBookingDialogProps {
  booking: Booking;
  onCancelled?: (updated: Booking) => void;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CancelBookingDialog({
  booking,
  onCancelled,
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}: CancelBookingDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [stage, setStage] = useState<"confirm" | "cancelling" | "done">("confirm");
  const [refundRef, setRefundRef] = useState<string>("");

  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = setControlledOpen !== undefined ? setControlledOpen : setInternalOpen;

  const isCancelled = booking.status === "cancelled";
  const refundAmount = booking.refundAmount ?? booking.total;

  const handleCancelBooking = async () => {
    if (isProcessing || isCancelled) return;
    setIsProcessing(true);
    setStage("cancelling");

    // 1. Mark booking as cancelled
    const cancelled = cancelBooking(booking.pnr);
    if (!cancelled) {
      setIsProcessing(false);
      setStage("confirm");
      toast.error("Could not cancel this booking.");
      return;
    }

    // 2. Simulate fast payment rail settlement
    await new Promise((resolve) => setTimeout(resolve, 1400));
    const settled = settleRefund(booking.pnr);
    const finalBooking = settled || cancelled;

    setRefundRef(finalBooking.refundRef ?? `RF${Date.now().toString().slice(-8)}`);
    setStage("done");
    setIsProcessing(false);

    toast.success(
      `Booking for PNR ${booking.pnr} cancelled. ${formatRupees(refundAmount)} credited to Rayl Wallet!`,
    );

    if (onCancelled) {
      onCancelled(finalBooking);
    }
  };

  const handleClose = (open: boolean) => {
    if (isProcessing) return;
    setIsOpen(open);
    if (!open) {
      setTimeout(() => setStage("confirm"), 300);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="destructive"
            className="min-h-11 gap-2"
            disabled={isCancelled}
          >
            <XCircle className="size-4" aria-hidden="true" />
            {isCancelled ? "Booking Cancelled" : "Cancel Ticket"}
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className="max-w-md p-6 sm:rounded-2xl">
        {stage === "confirm" && (
          <>
            <DialogHeader className="space-y-2 text-left">
              <div className="flex items-center gap-2 text-destructive">
                <ShieldAlert className="size-5" aria-hidden="true" />
                <DialogTitle className="font-display text-xl font-bold">
                  Cancel Ticket · PNR {booking.pnr}
                </DialogTitle>
              </div>
              <DialogDescription className="text-sm text-muted-foreground">
                Are you sure you want to cancel this booking? This action will release your reserved
                berths and initiate an instant refund to your Rayl Wallet.
              </DialogDescription>
            </DialogHeader>

            <div className="mt-4 space-y-3 rounded-xl border border-border bg-secondary/30 p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">
                  {booking.trainNumber} · {booking.trainName}
                </span>
                <Badge variant="outline" className="font-mono">
                  {booking.cls}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {stationLabel(booking.from)} ({booking.departure}) → {stationLabel(booking.to)} (
                {booking.arrival}) · {new Date(booking.date).toDateString()}
              </p>
              <div className="border-t border-border pt-2">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Passengers ({booking.passengers.length})</span>
                  <span className="truncate max-w-[200px]">
                    {booking.passengers.map((p) => p.name).join(", ")}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-success/30 bg-success/5 p-4 text-sm">
              <div className="flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1.5 text-success">
                  <ReceiptIndianRupee className="size-4" aria-hidden="true" /> Instant Wallet Refund
                </span>
                <span className="font-mono text-base text-success">
                  {formatRupees(refundAmount)}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                100% of the ticket fare ({formatRupees(refundAmount)}) will be credited to your Rayl
                Wallet instantly upon confirmation.
              </p>
            </div>

            <DialogFooter className="mt-6 flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => setIsOpen(false)}
              >
                Keep Ticket
              </Button>
              <Button
                type="button"
                variant="destructive"
                className="min-h-11 gap-2"
                onClick={handleCancelBooking}
              >
                <XCircle className="size-4" aria-hidden="true" />
                Confirm &amp; Refund {formatRupees(refundAmount)}
              </Button>
            </DialogFooter>
          </>
        )}

        {stage === "cancelling" && (
          <div className="py-8 text-center">
            <Loader2 className="mx-auto size-12 animate-spin text-primary" aria-hidden="true" />
            <h3 className="mt-4 font-display text-lg font-bold">Processing Cancellation</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Releasing seat reservation and crediting {formatRupees(refundAmount)} to your
              wallet...
            </p>
          </div>
        )}

        {stage === "done" && (
          <div className="py-4 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success/15 text-success">
              <CheckCircle2 className="size-8" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold">Cancellation Confirmed</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              PNR <span className="font-mono font-semibold">{booking.pnr}</span> has been cancelled.
            </p>
            <div className="mt-4 rounded-xl border border-border bg-card p-3 text-xs text-muted-foreground">
              <p className="font-mono font-medium text-foreground">Refund Ref: {refundRef}</p>
              <p className="mt-0.5 text-success font-semibold">
                +{formatRupees(refundAmount)} credited to Rayl Wallet
              </p>
            </div>
            <div className="mt-6 flex justify-center gap-3">
              <Button type="button" className="min-h-11 w-full" onClick={() => setIsOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
