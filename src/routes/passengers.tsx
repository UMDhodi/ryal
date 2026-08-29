import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Plus, Trash2, UserRound, Users, X } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePassengerProfiles, type PassengerProfile } from "@/lib/passengers";
import { RequireAuth } from "@/components/require-auth";

const BERTHS = ["No preference", "Lower", "Middle", "Upper", "Side lower", "Window"];
const GENDERS = ["Male", "Female", "Other"];

type Draft = { name: string; age: string; gender: string; berth: string };

const emptyDraft = (): Draft => ({ name: "", age: "", gender: "Male", berth: "No preference" });

export const Route = createFileRoute("/passengers")({
  head: () => ({
    meta: [
      { title: "Saved Passenger Profiles | Rayl" },
      {
        name: "description",
        content:
          "Add, edit and delete saved traveller profiles so Rayl can auto-fill passenger details during booking.",
      },
      { property: "og:title", content: "Saved Passenger Profiles | Rayl" },
      {
        property: "og:description",
        content: "Manage the travellers used to auto-fill your Rayl booking forms.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth
      title="Sign in for Saved Travellers"
      description="Sign in to manage your master traveller list for instant autofill during Tatkal and general bookings."
    >
      <PassengersPage />
    </RequireAuth>
  ),
});

function PassengersPage() {
  const { profiles, ready, save, update, removeProfile, clear } = usePassengerProfiles();
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const startEdit = (p: PassengerProfile) => {
    setEditingId(p.id);
    setDraft({ name: p.name, age: p.age, gender: p.gender, berth: p.berth });
    setError("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(emptyDraft());
    setError("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = draft.name.trim();
    const age = Number(draft.age);
    if (name.length < 2)
      return setError("Enter the traveller's full name (at least 2 characters).");
    if (!draft.age || Number.isNaN(age) || age < 1 || age > 120)
      return setError("Enter a valid age between 1 and 120.");
    if (editingId) {
      update(editingId, { ...draft, name });
      setMessage(`${name} updated.`);
    } else {
      if (profiles.length >= 10) return setError("You can save up to 10 travellers.");
      save({ ...draft, name });
      setMessage(`${name} saved.`);
    }
    cancelEdit();
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-3xl px-4 py-10">
        <header>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Passenger profiles</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Saved travellers appear as one-tap chips in the booking flow so you never retype
            details. Stored on this device only.
          </p>
        </header>

        <form
          onSubmit={submit}
          className="mt-6 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-rail"
          aria-labelledby="profile-form-title"
        >
          <h2
            id="profile-form-title"
            className="inline-flex items-center gap-2 font-display text-base font-semibold"
          >
            <UserRound className="size-4 text-accent" aria-hidden="true" />
            {editingId ? "Edit traveller" : "Add a traveller"}
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="profile-name">Full name</Label>
              <Input
                id="profile-name"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="As printed on your ID"
                className="h-11"
                aria-invalid={Boolean(error) && draft.name.trim().length < 2}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-age">Age</Label>
              <Input
                id="profile-age"
                inputMode="numeric"
                maxLength={3}
                value={draft.age}
                onChange={(e) => setDraft({ ...draft, age: e.target.value.replace(/\D/g, "") })}
                placeholder="34"
                className="h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-gender">Gender</Label>
              <Select value={draft.gender} onValueChange={(v) => setDraft({ ...draft, gender: v })}>
                <SelectTrigger id="profile-gender" className="h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GENDERS.map((g) => (
                    <SelectItem key={g} value={g}>
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="profile-berth">Berth preference</Label>
              <Select value={draft.berth} onValueChange={(v) => setDraft({ ...draft, berth: v })}>
                <SelectTrigger id="profile-berth" className="h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BERTHS.map((b) => (
                    <SelectItem key={b} value={b}>
                      {b}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div aria-live="polite">
            {error && (
              <p role="alert" className="mt-3 text-sm font-medium text-destructive">
                {error}
              </p>
            )}
            {!error && message && (
              <p className="mt-3 text-sm font-medium text-success">{message}</p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="submit" className="min-h-11">
              <Plus className="size-4" aria-hidden="true" />
              {editingId ? "Save changes" : "Add traveller"}
            </Button>
            {editingId && (
              <Button type="button" variant="outline" className="min-h-11" onClick={cancelEdit}>
                <X className="size-4" aria-hidden="true" /> Cancel
              </Button>
            )}
          </div>
        </form>

        <section className="mt-8" aria-labelledby="saved-profiles">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="saved-profiles"
              className="inline-flex items-center gap-2 font-display text-base font-semibold"
            >
              <Users className="size-4 text-muted-foreground" aria-hidden="true" /> Saved travellers
              {ready && ` (${profiles.length}/10)`}
            </h2>
            {ready && profiles.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                className="ml-auto min-h-11 text-muted-foreground"
                onClick={() => {
                  clear();
                  cancelEdit();
                  setMessage("All travellers removed.");
                }}
              >
                Clear all
              </Button>
            )}
          </div>

          {ready && profiles.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-dashed border-border p-10 text-center">
              <UserRound className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
              <p className="mt-3 font-semibold">No saved travellers yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add one above, or save a passenger while booking.
              </p>
              <Button asChild variant="outline" className="mt-4 min-h-11">
                <Link to="/trains" search={{}}>
                  Find trains
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="mt-3 space-y-2">
              {profiles.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm text-card-foreground"
                >
                  <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
                    {p.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="font-medium">{p.name}</span>
                  <span className="text-muted-foreground">
                    {p.age} · {p.gender} · {p.berth}
                  </span>
                  <span className="ml-auto flex gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-11"
                      aria-label={`Edit ${p.name}`}
                      onClick={() => startEdit(p)}
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-11"
                      aria-label={`Delete ${p.name}`}
                      onClick={() => {
                        removeProfile(p.id);
                        if (editingId === p.id) cancelEdit();
                        setMessage(`${p.name} deleted.`);
                      }}
                    >
                      <Trash2 className="size-4 text-destructive" aria-hidden="true" />
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
