import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, CheckCircle2, KeyRound, Loader2, Mail, TrainFront, User } from "lucide-react";
import { signInWithEmail, signUpWithEmail, isFirebaseConfigured } from "@/lib/firebase";

type AuthDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: "signin" | "signup";
};

export function AuthDialog({ open, onOpenChange, defaultTab = "signin" }: AuthDialogProps) {
  const [tab, setTab] = useState<"signin" | "signup">(defaultTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Sign In Form State
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPass, setSignInPass] = useState("");

  // Sign Up Form State
  const [signUpName, setSignUpName] = useState("");
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPass, setSignUpPass] = useState("");

  const resetForm = () => {
    setError("");
    setSuccess("");
    setSignInEmail("");
    setSignInPass("");
    setSignUpName("");
    setSignUpEmail("");
    setSignUpPass("");
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!signInEmail || !signInPass) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);
      await signInWithEmail(signInEmail.trim(), signInPass);
      setSuccess("Signed in successfully!");
      setTimeout(() => {
        onOpenChange(false);
        resetForm();
      }, 700);
    } catch (err: any) {
      const msg = err.message || "Failed to sign in";
      if (
        msg.includes("user-not-found") ||
        msg.includes("wrong-password") ||
        msg.includes("invalid-credential")
      ) {
        setError("Invalid email or password. Please try again.");
      } else if (msg.includes("invalid-email")) {
        setError("Please enter a valid email address.");
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!signUpEmail || !signUpPass) {
      setError("Email and password are required.");
      return;
    }
    if (signUpPass.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    try {
      setLoading(true);
      await signUpWithEmail(signUpEmail.trim(), signUpPass, signUpName.trim());
      setSuccess("Account created successfully! Welcome to Rayl.");
      setTimeout(() => {
        onOpenChange(false);
        resetForm();
      }, 800);
    } catch (err: any) {
      const msg = err.message || "Failed to create account";
      if (msg.includes("email-already-in-use")) {
        setError("An account with this email already exists. Please sign in.");
      } else if (msg.includes("weak-password")) {
        setError("Password is too weak. Please use a stronger password.");
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        onOpenChange(val);
        if (!val) resetForm();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center sm:text-left">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:mx-0">
            <TrainFront className="size-6" />
          </div>
          <DialogTitle className="mt-3 text-xl font-bold font-display">
            Welcome to Rayl IRCTC Express
          </DialogTitle>
          <DialogDescription>
            Manage your train bookings, live PNR tracking, wallet balance, and passenger profiles.
          </DialogDescription>
        </DialogHeader>

        {!isFirebaseConfigured && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400">
            <strong>Notice:</strong> Firebase keys are not added in <code>.env</code> yet. Add your
            project configuration in <code>.env</code> to activate live cloud synchronization.
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-xs text-success">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <Tabs
          value={tab}
          onValueChange={(v) => {
            setTab(v as any);
            setError("");
            setSuccess("");
          }}
          className="mt-2"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signin">Sign In</TabsTrigger>
            <TabsTrigger value="signup">Create Account</TabsTrigger>
          </TabsList>

          {/* SIGN IN TAB */}
          <TabsContent value="signin" className="mt-4 space-y-4">
            <form onSubmit={handleSignIn} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="signin-email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 size-4 text-muted-foreground" />
                  <Input
                    id="signin-email"
                    type="email"
                    placeholder="name@example.com"
                    value={signInEmail}
                    onChange={(e) => setSignInEmail(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signin-pass">Password</Label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-3 size-4 text-muted-foreground" />
                  <Input
                    id="signin-pass"
                    type="password"
                    placeholder="••••••••"
                    value={signInPass}
                    onChange={(e) => setSignInPass(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <Button type="submit" className="w-full mt-2" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" /> Signing In...
                  </>
                ) : (
                  "Sign In with Email"
                )}
              </Button>
            </form>
          </TabsContent>

          {/* SIGN UP TAB */}
          <TabsContent value="signup" className="mt-4 space-y-4">
            <form onSubmit={handleSignUp} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="signup-name">Full Name (Optional)</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 size-4 text-muted-foreground" />
                  <Input
                    id="signup-name"
                    type="text"
                    placeholder="e.g. Rahul Sharma"
                    value={signUpName}
                    onChange={(e) => setSignUpName(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 size-4 text-muted-foreground" />
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="name@example.com"
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-pass">Password (Min. 6 characters)</Label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-3 size-4 text-muted-foreground" />
                  <Input
                    id="signup-pass"
                    type="password"
                    placeholder="••••••••"
                    value={signUpPass}
                    onChange={(e) => setSignUpPass(e.target.value)}
                    className="pl-9"
                    minLength={6}
                    required
                  />
                </div>
              </div>

              <Button type="submit" className="w-full mt-2" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" /> Creating Account...
                  </>
                ) : (
                  "Create Free Account"
                )}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
