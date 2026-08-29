import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { QrCode, ScanLine, ExternalLink, ShieldCheck } from "lucide-react";
import type { Booking } from "@/lib/booking-store";
import { ticketQrPayload } from "@/lib/ticket-pdf";
import { Button } from "@/components/ui/button";

interface TicketQrCardProps {
  booking: Booking;
  className?: string;
}

export function TicketQrCard({ booking, className = "" }: TicketQrCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const generateQr = async () => {
      try {
        const payload = ticketQrPayload(booking);
        const url = await QRCode.toDataURL(payload, {
          margin: 1,
          width: 256,
          color: {
            dark: "#0f1c3f",
            light: "#ffffff",
          },
        });
        if (active) {
          setQrDataUrl(url);
        }
      } catch (err) {
        console.error("Failed to generate ticket QR code:", err);
      }
    };

    generateQr();
    return () => {
      active = false;
    };
  }, [booking]);

  const verifyUrl = ticketQrPayload(booking);

  return (
    <div
      className={`rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-rail ${className}`}
    >
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <ScanLine className="size-4 text-primary" aria-hidden="true" />
          <h3 className="font-display text-sm font-semibold">e-Ticket QR Verification</h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-medium text-success">
          <ShieldCheck className="size-3" /> IRCTC Verified
        </span>
      </div>

      <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:gap-5">
        <div className="relative flex size-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-white p-2 shadow-sm">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR Code for PNR ${booking.pnr}`}
              className="size-full object-contain"
            />
          ) : (
            <QrCode className="size-16 animate-pulse text-muted-foreground" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5 text-center sm:text-left">
          <p className="font-mono text-sm font-bold text-foreground">PNR {booking.pnr}</p>
          <p className="text-xs text-muted-foreground">
            Scan this 2D barcode with any smartphone camera or TTE scanning terminal to verify
            journey itinerary, coach, and passenger roster.
          </p>
          <div className="pt-2">
            <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
              <a href={verifyUrl} target="_blank" rel="noopener noreferrer">
                Open verification link <ExternalLink className="size-3" />
              </a>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
