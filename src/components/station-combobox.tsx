import { useState } from "react";
import { Check, ChevronsUpDown, MapPin, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { STATIONS } from "@/lib/rail-data";
import { useSavedStations } from "@/lib/local-store";
import { cn } from "@/lib/utils";

export function StationCombobox({
  id,
  value,
  onChange,
  label,
  exclude,
}: {
  id: string;
  value: string;
  onChange: (code: string) => void;
  label: string;
  exclude?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = STATIONS.find((s) => s.code === value);
  const { isSaved, toggle, saved } = useSavedStations();
  const options = STATIONS.filter((s) => s.code !== exclude).sort(
    (a, b) => Number(saved.includes(b.code)) - Number(saved.includes(a.code)),
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={`${label}: ${selected ? `${selected.name}, ${selected.code}` : "select a station"}`}
          className="h-12 w-full justify-between bg-background px-3 font-normal hover:bg-secondary! hover:text-foreground! focus:bg-background data-[state=open]:bg-background data-[state=open]:ring-2 data-[state=open]:ring-ring"
        >
          <span className="flex min-w-0 items-center gap-2">
            <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate">
              {selected ? selected.name : "Select station"}
              {selected ? (
                <span className="ml-1.5 font-mono text-xs text-muted-foreground">
                  {selected.code}
                </span>
              ) : null}
            </span>
          </span>
          <ChevronsUpDown className="size-4 shrink-0 opacity-50" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0" align="start">
        <Command
          filter={(itemValue, search) =>
            itemValue.toLowerCase().includes(search.toLowerCase()) ? 1 : 0
          }
        >
          <CommandInput placeholder="Search city, station or code…" />
          <CommandList>
            <CommandEmpty>No station found.</CommandEmpty>
            <CommandGroup heading="Stations">
              {options.map((s) => (
                <CommandItem
                  key={s.code}
                  value={`${s.name} ${s.city} ${s.code}`}
                  onSelect={() => {
                    onChange(s.code);
                    setOpen(false);
                  }}
                  className="gap-2"
                >
                  <Check
                    className={cn("size-4", value === s.code ? "opacity-100" : "opacity-0")}
                    aria-hidden="true"
                  />
                  <span className="flex-1 truncate">{s.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{s.code}</span>
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label={`${isSaved(s.code) ? "Unsave" : "Save"} ${s.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggle(s.code);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.stopPropagation();
                        toggle(s.code);
                      }
                    }}
                    className="inline-flex size-7 items-center justify-center rounded-md hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <Star
                      className={`size-4 ${isSaved(s.code) ? "fill-accent text-accent" : "text-muted-foreground"}`}
                      aria-hidden="true"
                    />
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
