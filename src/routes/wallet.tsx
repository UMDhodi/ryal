import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, Wallet as WalletIcon } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaymentMethods } from "@/components/payment-methods";
import { formatRupees, paymentMethod, useWallet } from "@/lib/wallet";
import { RequireAuth } from "@/components/require-auth";

export const Route = createFileRoute("/wallet")({
  head: () => ({
    meta: [
      { title: "Rayl Wallet" },
      {
        name: "description",
        content:
          "Top up your Rayl wallet in rupees with UPI, BHIM, GPay, PhonePe, Paytm, Amazon Pay, RuPay, Visa or Mastercard and pay for train tickets in one tap.",
      },
      { property: "og:title", content: "Rayl Wallet" },
      {
        property: "og:description",
        content: "Add money with UPI or cards and pay for tickets instantly from your wallet.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth
      title="Sign in to Access Rayl Wallet"
      description="Sign in to view your live balance, top up funds, and track all booking and refund transactions."
    >
      <WalletPage />
    </RequireAuth>
  ),
});

const QUICK = [200, 500, 1000, 2000];

function WalletPage() {
  const { balance, txns, ready, addMoney } = useWallet();
  const [amount, setAmount] = useState("500");
  const [method, setMethod] = useState("upi");
  const [message, setMessage] = useState("");

  const value = Number(amount);
  const valid = value >= 10 && value <= 50000;

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-3xl px-4 py-10">
        <header>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Rayl Wallet</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Keep rupees ready for instant ticket payments. Top up with UPI, BHIM, GPay, PhonePe,
            Paytm, Amazon Pay, RuPay, Visa or Mastercard.
          </p>
        </header>

        <section
          className="rail-hero mt-6 flex flex-wrap items-center gap-4 rounded-2xl p-6 shadow-rail"
          aria-labelledby="wallet-balance"
        >
          <span className="flex size-12 items-center justify-center rounded-xl bg-white/15">
            <WalletIcon className="size-6" aria-hidden="true" />
          </span>
          <div>
            <p id="wallet-balance" className="text-sm opacity-80">
              Available balance
            </p>
            <p className="font-display text-3xl font-bold tabular-nums" aria-live="polite">
              {ready ? formatRupees(balance) : "₹—"}
            </p>
          </div>
          <Button asChild variant="secondary" className="ml-auto min-h-11">
            <Link
              to="/trains"
              search={{
                from: "",
                to: "",
                date: new Date().toISOString().slice(0, 10),
                cls: "ALL",
                quota: "General",
              }}
            >
              Book a ticket
            </Link>
          </Button>
        </section>

        <form
          className="mt-6 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-rail"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            addMoney(value, method);
            setMessage(
              `${formatRupees(value)} added via ${paymentMethod(method)?.label ?? method} (demo).`,
            );
          }}
        >
          <h2 className="font-display text-lg font-semibold">Add money</h2>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <div className="min-w-40 flex-1 space-y-1.5">
              <Label htmlFor="wallet-amount">Amount in rupees (₹)</Label>
              <Input
                id="wallet-amount"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 5))}
                className="h-12 font-mono"
                aria-describedby="wallet-amount-help"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <Button
                  key={q}
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  onClick={() => setAmount(String(q))}
                >
                  +₹{q}
                </Button>
              ))}
            </div>
          </div>
          <p id="wallet-amount-help" className="mt-2 text-xs text-muted-foreground">
            Add between ₹10 and ₹50,000 per top-up.
          </p>

          <PaymentMethods value={method} onChange={setMethod} excludeWallet label="Top up using" />

          <Button type="submit" className="mt-5 min-h-11 px-8" disabled={!valid}>
            <Plus className="size-4" aria-hidden="true" /> Add{" "}
            {valid ? formatRupees(value) : "money"}
          </Button>
          <p className="mt-2 text-sm text-success" aria-live="polite">
            {message}
          </p>
        </form>

        <section className="mt-8" aria-labelledby="wallet-history">
          <h2 id="wallet-history" className="font-display text-lg font-semibold">
            Transaction history
          </h2>
          {ready && txns.length === 0 && (
            <p className="mt-2 text-sm text-muted-foreground">
              No wallet activity yet. Add money above to get started.
            </p>
          )}
          <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
            {txns.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <span
                  className={`flex size-8 items-center justify-center rounded-full ${
                    t.type === "credit" ? "bg-success/15 text-success" : "bg-secondary"
                  }`}
                >
                  {t.type === "credit" ? (
                    <ArrowDownLeft className="size-4" aria-hidden="true" />
                  ) : (
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block font-medium">{t.label}</span>
                  <span className="block text-xs text-muted-foreground">
                    {new Date(t.at).toLocaleString()}
                  </span>
                </span>
                <span
                  className={`ml-auto font-mono font-semibold ${t.type === "credit" ? "text-success" : ""}`}
                >
                  {t.type === "credit" ? "+" : "−"}
                  {formatRupees(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
