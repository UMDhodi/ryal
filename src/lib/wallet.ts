import { useCallback, useEffect, useState } from "react";
import {
  getWalletFromFirebase,
  saveWalletToFirebase,
  getCurrentUserId,
  auth,
} from "@/lib/firebase";

export type PaymentGroup = "wallet" | "upi" | "card";

export type PaymentMethod = {
  id: string;
  label: string;
  group: PaymentGroup;
  /** Short helper line shown under the label. */
  note: string;
  /** Brand accent used for the tile badge. */
  color: string;
};

/** Every payment rail Rayl accepts (demo checkout — no money moves). */
export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: "wallet",
    label: "Rayl Wallet",
    group: "wallet",
    note: "Instant, one-tap payment",
    color: "#0f4c81",
  },
  { id: "upi", label: "UPI", group: "upi", note: "Pay with any UPI ID", color: "#0b8457" },
  { id: "gpay", label: "Google Pay", group: "upi", note: "UPI · instant", color: "#1a73e8" },
  { id: "phonepe", label: "PhonePe", group: "upi", note: "UPI · instant", color: "#5f259f" },
  { id: "paytm", label: "Paytm", group: "upi", note: "UPI & Paytm balance", color: "#00baf2" },
  { id: "bhim", label: "BHIM", group: "upi", note: "NPCI UPI app", color: "#1b6ca8" },
  { id: "amazonpay", label: "Amazon Pay", group: "wallet", note: "Wallet & UPI", color: "#ff9900" },
  { id: "rupay", label: "RuPay", group: "card", note: "Debit & credit cards", color: "#097969" },
  { id: "visa", label: "Visa", group: "card", note: "Debit & credit cards", color: "#1a1f71" },
  {
    id: "mastercard",
    label: "Mastercard",
    group: "card",
    note: "Debit & credit cards",
    color: "#eb001b",
  },
];

export const GROUP_LABELS: Record<PaymentGroup, string> = {
  wallet: "Wallets",
  upi: "UPI & apps",
  card: "Cards",
};

export function paymentMethod(id: string) {
  return PAYMENT_METHODS.find((m) => m.id === id);
}

export type WalletTxn = {
  id: string;
  type: "credit" | "debit";
  amount: number;
  label: string;
  method: string;
  at: number;
};

export const WALLET_KEY = "railsetu:wallet";

type WalletState = { balance: number; txns: WalletTxn[] };

const EMPTY: WalletState = { balance: 0, txns: [] };

function read(): WalletState {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(WALLET_KEY);
    return raw ? (JSON.parse(raw) as WalletState) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function write(state: WalletState) {
  try {
    window.localStorage.setItem(WALLET_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable — wallet degrades quietly */
  }

  // Sync to Firebase under active user
  getCurrentUserId().then((uid) => {
    if (uid) {
      saveWalletToFirebase(state, uid).catch((err) => {
        console.warn("Could not sync wallet to Firestore:", err);
      });
    }
  });
}

/** Debits the wallet outside of React (used by the booking confirm step). */
export function debitWallet(amount: number, label: string): boolean {
  const state = read();
  if (state.balance < amount) return false;
  const next: WalletState = {
    balance: state.balance - amount,
    txns: [
      {
        id: `${Date.now()}`,
        type: "debit" as const,
        amount,
        label,
        method: "wallet",
        at: Date.now(),
      },
      ...state.txns,
    ].slice(0, 30),
  };
  write(next);
  return true;
}

/** Credits the wallet outside of React (refunds on cancellation / failed payments). */
export function creditWallet(amount: number, label: string, method = "wallet") {
  if (amount <= 0) return;
  const state = read();
  write({
    balance: state.balance + amount,
    txns: [
      { id: `${Date.now()}-r`, type: "credit" as const, amount, label, method, at: Date.now() },
      ...state.txns,
    ].slice(0, 30),
  });
}

/** Hydration-safe wallet balance + transaction history with Firebase sync. */
export function useWallet() {
  const [state, setState] = useState<WalletState>(EMPTY);
  const [ready, setReady] = useState(false);

  const syncWallet = useCallback(async () => {
    const local = read();
    setState(local);
    setReady(true);

    try {
      const uid = await getCurrentUserId();
      if (uid) {
        const cloud = await getWalletFromFirebase(uid);
        if (cloud) {
          // If cloud has newer or initialized balance, set it
          setState(cloud);
          try {
            window.localStorage.setItem(WALLET_KEY, JSON.stringify(cloud));
          } catch {}
        }
      }
    } catch (e) {
      console.warn("Could not load cloud wallet:", e);
    }
  }, []);

  useEffect(() => {
    void syncWallet();

    if (auth) {
      const unsub = auth.onAuthStateChanged(() => {
        void syncWallet();
      });
      return () => {
        unsub();
      };
    }
    return undefined;
  }, [syncWallet]);

  const refresh = useCallback(() => syncWallet(), [syncWallet]);

  const addMoney = useCallback((amount: number, method: string) => {
    const current = read();
    const next: WalletState = {
      balance: current.balance + amount,
      txns: [
        {
          id: `${Date.now()}`,
          type: "credit" as const,
          amount,
          label: `Money added via ${paymentMethod(method)?.label ?? method}`,
          method,
          at: Date.now(),
        },
        ...current.txns,
      ].slice(0, 30),
    };
    write(next);
    setState(next);
  }, []);

  const pay = useCallback((amount: number, label: string) => {
    const ok = debitWallet(amount, label);
    setState(read());
    return ok;
  }, []);

  const refund = useCallback((amount: number, label: string, method = "wallet") => {
    creditWallet(amount, label, method);
    setState(read());
  }, []);

  const clear = useCallback(() => {
    write(EMPTY);
    setState(EMPTY);
  }, []);

  return { balance: state.balance, txns: state.txns, ready, addMoney, pay, refund, refresh, clear };
}

export function formatRupees(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}
