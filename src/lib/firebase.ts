import { useEffect, useState } from "react";
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged,
  type User,
  type Auth,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  type Firestore,
} from "firebase/firestore";
import type { Booking } from "@/lib/booking-store";
import type { PassengerProfile } from "@/lib/passengers";
import type { RecentSearch, PnrHistoryItem } from "@/lib/local-store";
import type { WalletTxn } from "@/lib/wallet";
import { ALL_TRAINS, STATIONS, type Train, type Station } from "@/lib/rail-data";

// ---------------------------------------------------------------------------
// 1. Firebase Initialization with Safe Fallback
// ---------------------------------------------------------------------------

const firebaseConfig = {
  apiKey: import.meta.env["VITE_FIREBASE_API_KEY"] || "",
  authDomain: import.meta.env["VITE_FIREBASE_AUTH_DOMAIN"] || "",
  projectId: import.meta.env["VITE_FIREBASE_PROJECT_ID"] || "",
  storageBucket: import.meta.env["VITE_FIREBASE_STORAGE_BUCKET"] || "",
  messagingSenderId: import.meta.env["VITE_FIREBASE_MESSAGING_SENDER_ID"] || "",
  appId: import.meta.env["VITE_FIREBASE_APP_ID"] || "",
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && !firebaseConfig.apiKey.includes("YOUR_"),
);

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    authInstance = getAuth(app);
    dbInstance = getFirestore(app);
  } catch (err) {
    console.warn("Failed to initialize Firebase SDK:", err);
  }
}

export const firebaseApp = app;
export const auth = authInstance;
export const db = dbInstance;

// ---------------------------------------------------------------------------
// 2. Authentication State & Actions (Email/Password)
// ---------------------------------------------------------------------------

export type AuthUser = {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL?: string | null;
};

export async function signUpWithEmail(email: string, pass: string, name?: string): Promise<User> {
  if (!auth) {
    throw new Error(
      "Firebase Auth is not configured. Add VITE_FIREBASE_API_KEY to your .env file.",
    );
  }
  const credential = await createUserWithEmailAndPassword(auth, email, pass);
  if (name && credential.user) {
    await updateProfile(credential.user, { displayName: name });
  }

  // Initialize initial wallet and profile in Firestore
  if (db && credential.user) {
    try {
      await setDoc(doc(db, "users", credential.user.uid), {
        email,
        displayName: name || email.split("@")[0],
        createdAt: Date.now(),
      });

      // Default starter balance for demo testing
      await setDoc(doc(db, "users", credential.user.uid, "wallet", "main"), {
        balance: 5000,
        txns: [
          {
            id: `txn_welcome_${Date.now()}`,
            type: "credit",
            amount: 5000,
            label: "Welcome Bonus · Rayl Wallet",
            method: "wallet",
            at: Date.now(),
          },
        ],
      });
    } catch (e) {
      console.warn("Could not create initial user profile record in Firestore:", e);
    }
  }

  return credential.user;
}

export async function signInWithEmail(email: string, pass: string): Promise<User> {
  if (!auth) {
    throw new Error(
      "Firebase Auth is not configured. Add VITE_FIREBASE_API_KEY to your .env file.",
    );
  }
  const credential = await signInWithEmailAndPassword(auth, email, pass);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  if (auth) {
    await signOut(auth);
  }
}

/** Hook to observe live authentication changes. */
export function useAuth() {
  const [user, setUser] = useState<User | null>(auth?.currentUser ?? null);
  const [loading, setLoading] = useState(Boolean(isFirebaseConfigured));

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return {
    user,
    loading,
    isConfigured: isFirebaseConfigured,
    signIn: signInWithEmail,
    signUp: signUpWithEmail,
    signOut: signOutUser,
  };
}

export async function getCurrentUserId(): Promise<string | null> {
  return auth?.currentUser?.uid ?? null;
}

// ---------------------------------------------------------------------------
// 3. User Bookings Persistence
// ---------------------------------------------------------------------------

export async function saveBookingToFirebase(booking: Booking, explicitUid?: string): Promise<void> {
  const uid = explicitUid ?? (await getCurrentUserId());
  if (!db || !uid) return;

  try {
    // 1. User private booking subcollection
    await setDoc(doc(db, "users", uid, "bookings", booking.pnr), booking);
    // 2. Global shared booking for shareable links
    await setDoc(doc(db, "sharedBookings", booking.pnr), {
      ...booking,
      passengers: booking.passengers.map((p) => ({
        ...p,
        name: p.name.split(" ")[0] || "Passenger",
      })),
    });
  } catch (err) {
    console.error("Failed to save booking to Firestore:", err);
  }
}

export async function listBookingsFromFirebase(explicitUid?: string): Promise<Booking[]> {
  const uid = explicitUid ?? (await getCurrentUserId());
  if (!db || !uid) return [];

  try {
    const snap = await getDocs(
      query(collection(db, "users", uid, "bookings"), orderBy("bookedAt", "desc"), limit(50)),
    );
    return snap.docs.map((d) => d.data() as Booking);
  } catch (err) {
    console.error("Failed to list bookings from Firestore:", err);
    return [];
  }
}

export async function getBookingFromFirebase(
  pnr: string,
  explicitUid?: string,
): Promise<Booking | null> {
  if (!db) return null;
  const uid = explicitUid ?? (await getCurrentUserId());

  try {
    if (uid) {
      const userSnap = await getDoc(doc(db, "users", uid, "bookings", pnr));
      if (userSnap.exists()) return userSnap.data() as Booking;
    }
    const sharedSnap = await getDoc(doc(db, "sharedBookings", pnr));
    if (sharedSnap.exists()) return sharedSnap.data() as Booking;
  } catch (err) {
    console.error("Failed to get booking from Firestore:", err);
  }
  return null;
}

export async function deleteBookingFromFirebase(pnr: string, explicitUid?: string): Promise<void> {
  const uid = explicitUid ?? (await getCurrentUserId());
  if (!db || !uid) return;

  try {
    await deleteDoc(doc(db, "users", uid, "bookings", pnr));
  } catch (err) {
    console.error("Failed to delete booking from Firestore:", err);
  }
}

// ---------------------------------------------------------------------------
// 4. User Passenger Master List
// ---------------------------------------------------------------------------

export async function savePassengerToFirebase(
  passenger: PassengerProfile,
  explicitUid?: string,
): Promise<void> {
  const uid = explicitUid ?? (await getCurrentUserId());
  if (!db || !uid) return;

  try {
    await setDoc(doc(db, "users", uid, "passengerProfiles", passenger.id), passenger);
  } catch (err) {
    console.error("Failed to save passenger to Firestore:", err);
  }
}

export async function listPassengersFromFirebase(
  explicitUid?: string,
): Promise<PassengerProfile[]> {
  const uid = explicitUid ?? (await getCurrentUserId());
  if (!db || !uid) return [];

  try {
    const snap = await getDocs(collection(db, "users", uid, "passengerProfiles"));
    return snap.docs.map((d) => d.data() as PassengerProfile);
  } catch (err) {
    console.error("Failed to list passengers from Firestore:", err);
    return [];
  }
}

export async function deletePassengerFromFirebase(id: string, explicitUid?: string): Promise<void> {
  const uid = explicitUid ?? (await getCurrentUserId());
  if (!db || !uid) return;

  try {
    await deleteDoc(doc(db, "users", uid, "passengerProfiles", id));
  } catch (err) {
    console.error("Failed to delete passenger from Firestore:", err);
  }
}

// ---------------------------------------------------------------------------
// 5. User Wallet & Transactions
// ---------------------------------------------------------------------------

export type FirestoreWallet = {
  balance: number;
  txns: WalletTxn[];
};

export async function getWalletFromFirebase(explicitUid?: string): Promise<FirestoreWallet | null> {
  const uid = explicitUid ?? (await getCurrentUserId());
  if (!db || !uid) return null;

  try {
    const snap = await getDoc(doc(db, "users", uid, "wallet", "main"));
    if (snap.exists()) {
      return snap.data() as FirestoreWallet;
    }
  } catch (err) {
    console.error("Failed to get wallet from Firestore:", err);
  }
  return null;
}

export async function saveWalletToFirebase(
  walletState: FirestoreWallet,
  explicitUid?: string,
): Promise<void> {
  const uid = explicitUid ?? (await getCurrentUserId());
  if (!db || !uid) return;

  try {
    await setDoc(doc(db, "users", uid, "wallet", "main"), walletState);
  } catch (err) {
    console.error("Failed to save wallet to Firestore:", err);
  }
}

// ---------------------------------------------------------------------------
// 6. User Recent Searches & PNR History
// ---------------------------------------------------------------------------

export async function saveSearchToFirebase(
  search: RecentSearch,
  explicitUid?: string,
): Promise<void> {
  const uid = explicitUid ?? (await getCurrentUserId());
  if (!db || !uid) return;

  try {
    const searchId = `${search.from}_${search.to}_${search.date}_${search.cls}_${search.quota}`;
    await setDoc(doc(db, "users", uid, "recentSearches", searchId), search);
  } catch (err) {
    console.error("Failed to save recent search to Firestore:", err);
  }
}

export async function listSearchesFromFirebase(explicitUid?: string): Promise<RecentSearch[]> {
  const uid = explicitUid ?? (await getCurrentUserId());
  if (!db || !uid) return [];

  try {
    const snap = await getDocs(
      query(collection(db, "users", uid, "recentSearches"), orderBy("at", "desc"), limit(10)),
    );
    return snap.docs.map((d) => d.data() as RecentSearch);
  } catch (err) {
    console.error("Failed to list recent searches from Firestore:", err);
    return [];
  }
}

export async function savePnrHistoryToFirebase(
  item: PnrHistoryItem,
  explicitUid?: string,
): Promise<void> {
  const uid = explicitUid ?? (await getCurrentUserId());
  if (!db || !uid) return;

  try {
    await setDoc(doc(db, "users", uid, "pnrHistory", item.pnr), item);
  } catch (err) {
    console.error("Failed to save PNR history to Firestore:", err);
  }
}

// ---------------------------------------------------------------------------
// 7. Trains & Stations Catalog Seeding & Fetching
// ---------------------------------------------------------------------------

export async function seedCatalogToFirestore(): Promise<{
  trainsCount: number;
  stationsCount: number;
}> {
  if (!db) return { trainsCount: 0, stationsCount: 0 };

  try {
    // Seed stations
    for (const station of STATIONS) {
      await setDoc(doc(db, "stations", station.code), station);
    }

    // Seed master trains
    for (const train of ALL_TRAINS) {
      await setDoc(doc(db, "trains", train.number), train);
    }

    return { trainsCount: ALL_TRAINS.length, stationsCount: STATIONS.length };
  } catch (err) {
    console.error("Error seeding catalog to Firestore:", err);
    return { trainsCount: 0, stationsCount: 0 };
  }
}

export async function fetchTrainsFromFirestore(): Promise<Train[]> {
  if (!db) return ALL_TRAINS;

  try {
    const snap = await getDocs(collection(db, "trains"));
    if (snap.empty) {
      return ALL_TRAINS;
    }
    return snap.docs.map((d) => d.data() as Train);
  } catch (err) {
    console.warn("Could not fetch trains from Firestore, using local dataset:", err);
    return ALL_TRAINS;
  }
}

export async function fetchStationsFromFirestore(): Promise<Station[]> {
  if (!db) return STATIONS;

  try {
    const snap = await getDocs(collection(db, "stations"));
    if (snap.empty) {
      return STATIONS;
    }
    return snap.docs.map((d) => d.data() as Station);
  } catch (err) {
    console.warn("Could not fetch stations from Firestore, using local dataset:", err);
    return STATIONS;
  }
}
