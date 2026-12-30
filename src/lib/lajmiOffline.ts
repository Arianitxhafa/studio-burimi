import { onlineManager } from "@tanstack/react-query";
import { AppState, Platform } from "react-native";
import { useSyncExternalStore } from "react";
import { eshteOnline } from "./lidhja";

// Shiriti "Pa internet" del për pak kohë, që të mos e mbulojë faqen gjatë gjithë kohës:
// "lajm" kur humbet lidhja ose hapet aplikacioni, "veprim" kur diçka që do internet nuk u krye.
export type LajmiOffline = "lajm" | "veprim" | null;

const KOHA_MS = 5000;
let lajmi: LajmiOffline = null;
let mbyllja: ReturnType<typeof setTimeout> | null = null;
const degjuesit = new Set<() => void>();

function vendos(iRi: LajmiOffline) {
  if (mbyllja) clearTimeout(mbyllja);
  mbyllja = iRi ? setTimeout(() => vendos(null), KOHA_MS) : null;
  if (iRi === lajmi) return;
  lajmi = iRi;
  degjuesit.forEach((degjo) => degjo());
}

// Thirret kur një veprim dështon; me internet nuk bën asgjë.
export function kujtoOffline() {
  if (!eshteOnline()) vendos("veprim");
}

// Në server (faqet e web-it) s'ka lidhje për të dëgjuar.
if (Platform.OS !== "web" || typeof window !== "undefined") {
  onlineManager.subscribe((online) => vendos(online ? null : "lajm"));
  AppState.addEventListener("change", (gjendja) => {
    if (gjendja === "active" && !eshteOnline()) vendos("lajm");
  });
}

export function useLajmiOffline(): LajmiOffline {
  return useSyncExternalStore(
    (ndryshim) => {
      degjuesit.add(ndryshim);
      return () => degjuesit.delete(ndryshim);
    },
    () => lajmi,
    () => null,
  );
}
