import { useState, type ReactNode } from "react";
import { HelpCircle, Info } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { TATKAL_CHARGE, TATKAL_RULES } from "@/lib/tatkal";
import { CLASS_LABELS, type ClassCode } from "@/lib/rail-data";

/** Small accessible "?" affordance: hover, focus or tap all reveal the hint. */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={label}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Info className="size-3.5" aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-64 text-xs leading-relaxed">
          {children}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

const FAQ: { q: string; a: ReactNode }[] = [
  {
    q: "What exactly is the countdown showing?",
    a: (
      <>
        Time left until the Tatkal window opens for that class group. Tatkal opens one day before
        the journey date — 10:00 AM IST for AC classes and 11:00 AM IST for non-AC classes. Once it
        opens, the counter switches to “Book now” and stays bookable until midnight IST of the
        journey date.
      </>
    ),
  },
  {
    q: "Who is eligible to book Tatkal?",
    a: (
      <>
        Any passenger travelling within one day of booking, with a maximum of 4 passengers on a
        single Tatkal ticket. One original photo ID (Aadhaar, PAN, passport, driving licence or
        voter ID) must be carried during the journey. AC First Class (1A) has no Tatkal quota at
        all.
      </>
    ),
  },
  {
    q: "How is the Tatkal charge calculated?",
    a: (
      <>
        Tatkal charge is a flat per-class amount added <em>per passenger</em> on top of the base
        fare:
        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-xs">
          {(Object.keys(TATKAL_CHARGE) as ClassCode[]).map((cls) => (
            <li key={cls} className="flex justify-between">
              <span>{CLASS_LABELS[cls]}</span>
              <span>₹{TATKAL_CHARGE[cls]}</span>
            </li>
          ))}
        </ul>
        <span className="mt-2 block">
          Total = (base fare + Tatkal charge) × passengers + ₹20 convenience fee per passenger.
        </span>
      </>
    ),
  },
  {
    q: "Can I cancel a Tatkal ticket?",
    a: (
      <>
        Confirmed Tatkal tickets are non-refundable. Refunds apply only when the train is cancelled
        or runs abnormally late, or when the ticket stays waitlisted after charting.
      </>
    ),
  },
];

export function TatkalHelpDialog({ className }: { className?: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className={`min-h-11 ${className ?? ""}`}>
          <HelpCircle className="size-4" aria-hidden="true" />
          Rules &amp; FAQ
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">Tatkal rules &amp; FAQ</DialogTitle>
          <DialogDescription>
            How the countdown, eligibility and charge calculation work on Rayl.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2 rounded-xl bg-secondary/50 p-4 text-sm text-muted-foreground">
          {TATKAL_RULES.map((rule) => (
            <li key={rule}>· {rule}</li>
          ))}
        </ul>

        <Accordion type="single" collapsible className="w-full">
          {FAQ.map((item, i) => (
            <AccordionItem key={item.q} value={`faq-${i}`}>
              <AccordionTrigger className="text-left text-sm">{item.q}</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </DialogContent>
    </Dialog>
  );
}
