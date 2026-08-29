import { useState } from "react";
import { useAuth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { AuthDialog } from "@/components/auth-dialog";
import { Lock, LogIn, TrainFront } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

type RequireAuthProps = {
  title?: string;
  description?: string;
  children: React.ReactNode;
};

export function RequireAuth({
  title = "Sign In Required",
  description = "Please create an account or sign in to access this feature, manage bookings, and view your wallet balance.",
  children,
}: RequireAuthProps) {
  const { user, loading } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="flex flex-col items-center gap-3">
            <div className="size-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <p className="text-sm text-muted-foreground">Checking authentication...</p>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <main id="main-content" className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="mx-auto max-w-md w-full rounded-2xl border border-border bg-card p-8 text-center shadow-rail">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Lock className="size-7" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold">{title}</h1>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{description}</p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                type="button"
                className="min-h-11 w-full gap-2"
                onClick={() => {
                  setAuthTab("signin");
                  setAuthOpen(true);
                }}
              >
                <LogIn className="size-4" /> Sign In
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 w-full"
                onClick={() => {
                  setAuthTab("signup");
                  setAuthOpen(true);
                }}
              >
                Create Account
              </Button>
            </div>
          </div>
        </main>
        <SiteFooter />
        <AuthDialog open={authOpen} onOpenChange={setAuthOpen} defaultTab={authTab} />
      </div>
    );
  }

  return <>{children}</>;
}
