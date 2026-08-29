import { useCallback, useEffect } from "react";
import { useLocalList } from "@/lib/local-store";
import {
  savePassengerToFirebase,
  listPassengersFromFirebase,
  deletePassengerFromFirebase,
  getCurrentUserId,
  auth,
} from "@/lib/firebase";

export type PassengerProfile = {
  id: string;
  name: string;
  age: string;
  gender: string;
  berth: string;
};

export const PASSENGER_PROFILES_KEY = "railsetu:passenger-profiles";

export function profileId(name: string, age: string) {
  return `${name.trim().toLowerCase()}-${age}`;
}

/** Saved travellers, synchronized with Firebase Firestore when signed in. */
export function usePassengerProfiles() {
  const { items, ready, add, remove, clear, setAll } = useLocalList<PassengerProfile>(
    PASSENGER_PROFILES_KEY,
    15,
  );

  // Sync with Firestore when auth changes
  useEffect(() => {
    async function syncCloud() {
      try {
        const uid = await getCurrentUserId();
        if (uid) {
          const cloudList = await listPassengersFromFirebase(uid);
          if (cloudList.length > 0) {
            setAll(cloudList);
          }
        }
      } catch (e) {
        console.warn("Could not sync cloud passenger profiles:", e);
      }
    }

    void syncCloud();
    if (auth) {
      const unsub = auth.onAuthStateChanged(() => {
        void syncCloud();
      });
      return () => {
        unsub();
      };
    }
    return undefined;
  }, [setAll]);

  const save = useCallback(
    (p: Omit<PassengerProfile, "id">) => {
      const name = p.name.trim();
      if (name.length < 2 || !p.age) return;
      const profile: PassengerProfile = { ...p, name, id: profileId(name, p.age) };
      add(profile, (a, b) => a.id === b.id);

      savePassengerToFirebase(profile).catch((err) => {
        console.warn("Could not save passenger profile to Firestore:", err);
      });
    },
    [add],
  );

  /** Edit an existing traveller in place, keeping list order. */
  const update = useCallback(
    (id: string, patch: Omit<PassengerProfile, "id">) => {
      const name = patch.name.trim();
      if (name.length < 2 || !patch.age) return;
      const profile: PassengerProfile = { ...patch, name, id: profileId(name, patch.age) };
      setAll(
        items.map((p) =>
          p.id === id ? profile : p,
        ),
      );

      savePassengerToFirebase(profile).catch((err) => {
        console.warn("Could not update passenger profile in Firestore:", err);
      });
    },
    [items, setAll],
  );

  const removeProfile = useCallback(
    (id: string) => {
      remove((p) => p.id === id);
      deletePassengerFromFirebase(id).catch((err) => {
        console.warn("Could not delete passenger profile from Firestore:", err);
      });
    },
    [remove],
  );

  const has = useCallback((id: string) => items.some((p) => p.id === id), [items]);

  return { profiles: items, ready, save, update, removeProfile, clear, has };
}
