import { Check } from "lucide-react";
import {
  GROUP_LABELS,
  PAYMENT_METHODS,
  formatRupees,
  type PaymentGroup,
} from "@/lib/wallet";
import { PaymentIcon } from "@/components/payment-icons";

const GROUP_ORDER: PaymentGroup[] = ["wallet", "upi", "card"];


type Props = {
  value: string;
  onChange: (id: string) => void;
  /** Wallet balance so the wallet tile can show funds / shortfall. */
  walletBalance?: number;
  /** Amount being paid — used to flag an underfunded wallet. */
  amount?: number;
  /** Hide the wallet option (e.g. when topping the wallet up). */
  excludeWallet?: boolean;
  label?: string;
};

export function PaymentMethods({
  value,
  onChange,
  walletBalance = 0,
  amount = 0,
  excludeWallet = false,
  label = "Payment method",
}: Props) {
  const methods = PAYMENT_METHODS.filter((m) => !(excludeWallet && m.id === "wallet"));
  const walletShort = amount > 0 && walletBalance < amount;

  return (
    <fieldset className="mt-4">
      <legend className="font-display text-base font-semibold">{label}</legend>
      <p className="mt-1 text-sm text-muted-foreground">
        All amounts are in Indian rupees (₹). Demo checkout — no real money is charged.
      </p>

      {GROUP_ORDER.map((group) => {
        const items = methods.filter((m) => m.group === group);
        if (!items.length) return null;
        return (
          <div key={group} className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {GROUP_LABELS[group]}
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {items.map((m) => {
                const active = value === m.id;
                const short = m.id === "wallet" && walletShort;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange(m.id)}
                    className={`flex min-h-14 items-center gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                      active ? "border-primary bg-primary/5" : "border-border hover:bg-secondary/50"
                    } ${short ? "border-warning/60" : ""}`}
                  >
                    <PaymentIcon id={m.id} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{m.label}</span>
                      <span
                        className={`block truncate text-xs ${short ? "text-warning" : "text-muted-foreground"}`}
                      >
                        {m.id === "wallet"
                          ? `Balance ${formatRupees(walletBalance)}${short ? ` · short by ${formatRupees(amount - walletBalance)}` : ""}`
                          : m.note}
                      </span>
                    </span>

                    {active && (
                      <Check className="ml-auto size-4 shrink-0 text-primary" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </fieldset>
  );
}
