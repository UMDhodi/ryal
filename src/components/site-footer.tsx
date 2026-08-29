import { Link } from "@tanstack/react-router";
import { TrainFront } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-card">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <TrainFront className="size-4" aria-hidden="true" />
            </span>
            <span className="font-display font-bold">
              Rail<span className="text-accent">Setu</span>
            </span>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            A faster, clearer way to search Indian Railways trains, seats and PNR status.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Travel</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/trains" className="hover:text-foreground">
                Find trains
              </Link>
            </li>
            <li>
              <Link to="/pnr" className="hover:text-foreground">
                PNR status
              </Link>
            </li>
            <li>
              <Link to="/live" className="hover:text-foreground">
                Live running status
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Support</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>Refund rules</li>
            <li>Tatkal timings</li>
            <li>Cancellation charges</li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Helpline</h4>
          <p className="mt-3 font-mono text-2xl font-bold">139</p>
          <p className="text-sm text-muted-foreground">Rail Madad, 24×7</p>
        </div>
      </div>
      <div className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        Demo project — schedules and availability are simulated. Not affiliated with IRCTC.
      </div>
    </footer>
  );
}
