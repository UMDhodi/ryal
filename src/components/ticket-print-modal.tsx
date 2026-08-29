import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { CheckCircle2, Download, Printer, QrCode, Sparkles, TrainFront, Zap } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { downloadTicketPdf, ticketQrPayload } from "@/lib/ticket-pdf";
import type { Booking } from "@/lib/booking-store";
import { CLASS_LABELS, stationLabel, type ClassCode } from "@/lib/rail-data";
import { formatRupees } from "@/lib/wallet";

interface TicketPrintModalProps {
  booking: Booking;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function TicketPrintModal({
  booking,
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}: TicketPrintModalProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [printingPhase, setPrintingPhase] = useState<"idle" | "rendering" | "printing" | "ready">(
    "idle",
  );
  const [progress, setProgress] = useState(0);
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = setControlledOpen !== undefined ? setControlledOpen : setInternalOpen;

  // Generate QR for preview
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(ticketQrPayload(booking), {
      margin: 1,
      width: 160,
      color: { dark: "#0f1c3f", light: "#ffffff" },
    }).then((url) => {
      if (active) setQrUrl(url);
    });
    return () => {
      active = false;
    };
  }, [booking]);

  const startPrintingAnimation = async () => {
    setPrintingPhase("rendering");
    setProgress(15);

    await new Promise((r) => setTimeout(r, 400));
    setProgress(45);
    setPrintingPhase("printing");

    await new Promise((r) => setTimeout(r, 900));
    setProgress(85);

    await new Promise((r) => setTimeout(r, 500));
    setProgress(100);
    setPrintingPhase("ready");

    // Automatically trigger PDF download
    try {
      await downloadTicketPdf(booking);
    } catch (e) {
      console.error("PDF generation error:", e);
    }
  };

  const handleOpen = (nextOpen: boolean) => {
    setIsOpen(nextOpen);
    if (nextOpen) {
      startPrintingAnimation();
    } else {
      setTimeout(() => {
        setPrintingPhase("idle");
        setProgress(0);
      }, 300);
    }
  };

  const handleDirectPrint = () => {
    window.print();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpen}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <Button type="button" className="min-h-11 gap-2">
            <Printer className="size-4" aria-hidden="true" />
            Print / Download PDF Ticket
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className="max-w-xl overflow-hidden p-6 sm:rounded-3xl">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-primary">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Printer className="size-5" />
              </span>
              <div>
                <DialogTitle className="font-display text-lg font-bold">
                  e-Ticket Thermal Printer
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  PNR {booking.pnr} · {booking.trainNumber} {booking.trainName}
                </p>
              </div>
            </div>
            <Badge
              variant={printingPhase === "ready" ? "default" : "secondary"}
              className="gap-1.5 font-mono text-xs"
            >
              {printingPhase === "ready" ? (
                <>
                  <CheckCircle2 className="size-3 text-success" /> Ready
                </>
              ) : (
                <>
                  <Zap className="size-3 animate-pulse text-amber-500" /> Printing
                </>
              )}
            </Badge>
          </div>
        </DialogHeader>

        {/* Printer Output Slot & Animated Paper */}
        <div className="relative mt-3 overflow-hidden rounded-2xl border-4 border-foreground/15 bg-neutral-900 p-2 shadow-inner">
          {/* Top Printer Dispenser Slot */}
          <div className="relative z-20 flex h-4 w-full items-center justify-center rounded-lg bg-neutral-800 shadow-md">
            <div className="h-1.5 w-3/4 rounded-full bg-neutral-950/80 shadow-inner" />
          </div>

          {/* Ticket Body Sliding Out */}
          <div className="relative z-10 max-h-[380px] overflow-hidden px-2 pt-2">
            <div
              className={`relative rounded-xl border border-border bg-card p-5 text-card-foreground shadow-2xl transition-all duration-700 ${
                printingPhase === "ready"
                  ? "translate-y-0 opacity-100"
                  : printingPhase === "printing"
                    ? "animate-ticket-eject opacity-100"
                    : "-translate-y-12 opacity-40"
              }`}
            >
              {/* Laser Scan Line Overlay while printing */}
              {printingPhase === "printing" && (
                <div
                  className="pointer-events-none absolute inset-x-0 z-30 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_12px_#22d3ee] animate-laser-scan"
                  aria-hidden="true"
                />
              )}

              {/* Ticket Header */}
              <div className="flex items-center justify-between border-b border-dashed border-border pb-3">
                <div className="flex items-center gap-2">
                  <TrainFront className="size-5 text-primary" />
                  <div>
                    <p className="font-display text-sm font-bold">INDIAN RAILWAYS · RAYL</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest">
                      Electronic Reservation Slip (ERS)
                    </p>
                  </div>
                </div>
                <Badge variant="secondary" className="font-mono text-xs">
                  {CLASS_LABELS[booking.cls as ClassCode] ?? booking.cls}
                </Badge>
              </div>

              {/* Journey Details & QR Section */}
              <div className="mt-4 grid grid-cols-[1fr_auto] gap-3">
                <div className="space-y-1 text-xs">
                  <p className="font-mono text-sm font-bold text-primary">PNR: {booking.pnr}</p>
                  <p className="font-medium text-foreground">
                    {booking.trainNumber} · {booking.trainName}
                  </p>
                  <p className="text-muted-foreground">
                    {stationLabel(booking.from)} ({booking.departure}) → {stationLabel(booking.to)}{" "}
                    ({booking.arrival})
                  </p>
                  <p className="text-muted-foreground">
                    Date:{" "}
                    <strong className="text-foreground">
                      {new Date(booking.date).toDateString()}
                    </strong>{" "}
                    · Quota: {booking.quota}
                  </p>
                </div>

                {/* QR Code Container */}
                <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-white p-1.5 shadow-sm">
                  {qrUrl ? (
                    <img src={qrUrl} alt="Ticket QR Code" className="size-20 object-contain" />
                  ) : (
                    <QrCode className="size-20 animate-pulse text-muted-foreground" />
                  )}
                  <span className="mt-0.5 text-[9px] font-mono text-neutral-600">
                    SCAN TO VERIFY
                  </span>
                </div>
              </div>

              {/* Passengers List */}
              <div className="mt-3 border-t border-dashed border-border pt-2 text-xs">
                <p className="font-semibold text-muted-foreground">
                  Passengers ({booking.passengers.length}):
                </p>
                <div className="mt-1 space-y-1">
                  {booking.passengers.map((p, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded bg-secondary/40 px-2 py-1"
                    >
                      <span className="font-medium">
                        {idx + 1}. {p.name} ({p.age}, {p.gender})
                      </span>
                      <span className="font-mono font-semibold text-primary">
                        {p.coach} / {p.seat} · {p.berth}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Fare Footer */}
              <div className="mt-3 flex items-center justify-between border-t border-border pt-2 text-xs">
                <span className="text-muted-foreground">
                  Status: <strong className="text-success">CONFIRMED</strong>
                </span>
                <span className="font-mono font-bold text-foreground">
                  Total Paid: {formatRupees(booking.total)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Bar & Status Text */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {printingPhase === "rendering" && "Synthesizing QR seal & itinerary..."}
              {printingPhase === "printing" && "Ejecting thermal e-ticket slip..."}
              {printingPhase === "ready" && "e-Ticket generated & PDF downloaded successfully!"}
            </span>
            <span className="font-mono font-bold">{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Dialog Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDirectPrint}
            className="gap-1.5"
          >
            <Printer className="size-4" /> Print via System Dialog
          </Button>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void downloadTicketPdf(booking)}
              className="gap-1.5"
            >
              <Download className="size-4" /> Re-download PDF
            </Button>
            <Button type="button" size="sm" onClick={() => setIsOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
