import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ChevronDown,
  Menu,
  ReceiptIndianRupee,
  Search,
  Ticket,
  TrainFront,
  Users,
  Wallet,
  Radar,
  FileText,
  Zap,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/firebase";
import { AuthDialog } from "@/components/auth-dialog";

const linkBase =
  "rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const activeClass = "bg-secondary text-foreground shadow-[inset_0_-2px_0_0_var(--color-primary)]";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const { user, signOut } = useAuth();

  const handleOpenAuth = (tab: "signin" | "signup") => {
    setAuthTab(tab);
    setAuthOpen(true);
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-xl">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
        >
          Skip to main content
        </a>
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="Rayl home">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <TrainFront className="size-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">
              Rayl<span className="text-accent">.</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            <Link
              to="/"
              className={linkBase}
              activeProps={{ className: activeClass, "aria-current": "page" }}
              activeOptions={{ exact: true }}
            >
              Book Ticket
            </Link>
            <Link
              to="/trains"
              className={linkBase}
              activeProps={{ className: activeClass, "aria-current": "page" }}
            >
              Find Trains
            </Link>
            <Link
              to="/tatkal"
              search={{ from: "", to: "", date: "" }}
              className={linkBase}
              activeProps={{ className: activeClass, "aria-current": "page" }}
            >
              Tatkal
            </Link>
            <Link
              to="/pnr"
              className={linkBase}
              activeProps={{ className: activeClass, "aria-current": "page" }}
            >
              PNR Status
            </Link>
            <Link
              to="/live"
              className={linkBase}
              activeProps={{ className: activeClass, "aria-current": "page" }}
            >
              Live Status
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className={`${linkBase} inline-flex items-center gap-1`}>
                  My Travel
                  <ChevronDown className="size-4" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                <DropdownMenuLabel>Trips & payments</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/booking" search={{ pnr: "" }} className="flex items-start gap-3">
                    <Ticket className="mt-0.5 size-4 text-primary" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-medium">My Bookings</span>
                      <span className="block text-xs text-muted-foreground">
                        Journey status timeline
                      </span>
                    </span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to="/booking-details"
                    search={{ pnr: "" }}
                    className="flex items-start gap-3"
                  >
                    <FileText className="mt-0.5 size-4 text-primary" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-medium">Booking Details</span>
                      <span className="block text-xs text-muted-foreground">
                        Passengers, fare, history
                      </span>
                    </span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/receipt" search={{ pnr: "" }} className="flex items-start gap-3">
                    <ReceiptIndianRupee className="mt-0.5 size-4 text-primary" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-medium">Receipts</span>
                      <span className="block text-xs text-muted-foreground">
                        Payments, refunds, cancel
                      </span>
                    </span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/passengers" className="flex items-start gap-3">
                    <Users className="mt-0.5 size-4 text-primary" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-medium">Travellers</span>
                      <span className="block text-xs text-muted-foreground">
                        Saved passenger profiles
                      </span>
                    </span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/wallet" className="flex items-start gap-3">
                    <Wallet className="mt-0.5 size-4 text-primary" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-medium">Wallet</span>
                      <span className="block text-xs text-muted-foreground">
                        Balance and transactions
                      </span>
                    </span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          <div className="ml-auto hidden items-center gap-2 md:flex">
            <ThemeToggle />

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2 font-medium">
                    <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                      {(user.displayName || user.email || "U").charAt(0).toUpperCase()}
                    </span>
                    <span className="max-w-[120px] truncate">
                      {user.displayName || user.email?.split("@")[0]}
                    </span>
                    <ChevronDown className="size-3.5 opacity-60" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-semibold leading-none">
                        {user.displayName || "Rail Passenger"}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground truncate">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/booking" search={{ pnr: "" }} className="flex items-center gap-2">
                      <Ticket className="size-4 text-primary" /> My Bookings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/wallet" className="flex items-center gap-2">
                      <Wallet className="size-4 text-primary" /> Wallet & Balance
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/passengers" className="flex items-center gap-2">
                      <Users className="size-4 text-primary" /> Saved Travellers
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => signOut()}
                    className="flex items-center gap-2 text-destructive focus:text-destructive cursor-pointer"
                  >
                    <LogOut className="size-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => handleOpenAuth("signin")}>
                  Sign in
                </Button>
                <Button size="sm" onClick={() => handleOpenAuth("signup")}>
                  Create account
                </Button>
              </>
            )}
          </div>

          <div className="ml-auto flex items-center gap-1 md:hidden">
            <ThemeToggle />
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11"
                  aria-label="Open navigation menu"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 overflow-y-auto">
                <SheetTitle className="px-1 pt-1">Menu</SheetTitle>
                <nav aria-label="Mobile" className="mt-4 flex flex-col gap-1">
                  {user && (
                    <div className="mb-3 rounded-lg border border-border bg-secondary/50 p-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                          {(user.displayName || user.email || "U").charAt(0).toUpperCase()}
                        </span>
                        <div className="overflow-hidden">
                          <p className="text-xs font-semibold truncate">
                            {user.displayName || "Passenger"}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate">{user.email}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Plan a trip
                  </p>
                  <Link
                    to="/"
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                    activeProps={{
                      className: "bg-secondary text-foreground",
                      "aria-current": "page",
                    }}
                    activeOptions={{ exact: true }}
                  >
                    <Ticket className="size-4 text-primary" aria-hidden="true" />
                    Book Ticket
                  </Link>
                  <Link
                    to="/trains"
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                    activeProps={{
                      className: "bg-secondary text-foreground",
                      "aria-current": "page",
                    }}
                  >
                    <Search className="size-4 text-primary" aria-hidden="true" />
                    Find Trains
                  </Link>
                  <Link
                    to="/tatkal"
                    search={{ from: "", to: "", date: "" }}
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                    activeProps={{
                      className: "bg-secondary text-foreground",
                      "aria-current": "page",
                    }}
                  >
                    <Zap className="size-4 text-primary" aria-hidden="true" />
                    Tatkal
                  </Link>
                  <Link
                    to="/pnr"
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                    activeProps={{
                      className: "bg-secondary text-foreground",
                      "aria-current": "page",
                    }}
                  >
                    <FileText className="size-4 text-primary" aria-hidden="true" />
                    PNR Status
                  </Link>
                  <Link
                    to="/live"
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                    activeProps={{
                      className: "bg-secondary text-foreground",
                      "aria-current": "page",
                    }}
                  >
                    <Radar className="size-4 text-primary" aria-hidden="true" />
                    Live Status
                  </Link>

                  <p className="mt-4 px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    My travel
                  </p>
                  <Link
                    to="/booking"
                    search={{ pnr: "" }}
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                    activeProps={{
                      className: "bg-secondary text-foreground",
                      "aria-current": "page",
                    }}
                  >
                    <Ticket className="size-4 text-primary" aria-hidden="true" />
                    My Bookings
                  </Link>
                  <Link
                    to="/booking-details"
                    search={{ pnr: "" }}
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                    activeProps={{
                      className: "bg-secondary text-foreground",
                      "aria-current": "page",
                    }}
                  >
                    <FileText className="size-4 text-primary" aria-hidden="true" />
                    Booking Details
                  </Link>
                  <Link
                    to="/receipt"
                    search={{ pnr: "" }}
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                    activeProps={{
                      className: "bg-secondary text-foreground",
                      "aria-current": "page",
                    }}
                  >
                    <ReceiptIndianRupee className="size-4 text-primary" aria-hidden="true" />
                    Receipts
                  </Link>
                  <Link
                    to="/passengers"
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                    activeProps={{
                      className: "bg-secondary text-foreground",
                      "aria-current": "page",
                    }}
                  >
                    <Users className="size-4 text-primary" aria-hidden="true" />
                    Travellers
                  </Link>
                  <Link
                    to="/wallet"
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                    activeProps={{
                      className: "bg-secondary text-foreground",
                      "aria-current": "page",
                    }}
                  >
                    <Wallet className="size-4 text-primary" aria-hidden="true" />
                    Wallet
                  </Link>

                  <div className="mt-5 pt-3 border-t border-border">
                    {user ? (
                      <Button
                        variant="outline"
                        className="w-full justify-center gap-2 text-destructive border-destructive/20 hover:bg-destructive/10"
                        onClick={() => {
                          signOut();
                          setOpen(false);
                        }}
                      >
                        <LogOut className="size-4" /> Sign out
                      </Button>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => {
                            setOpen(false);
                            handleOpenAuth("signin");
                          }}
                        >
                          Sign in
                        </Button>
                        <Button
                          className="w-full"
                          onClick={() => {
                            setOpen(false);
                            handleOpenAuth("signup");
                          }}
                        >
                          Create account
                        </Button>
                      </div>
                    )}
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} defaultTab={authTab} />
    </>
  );
}
