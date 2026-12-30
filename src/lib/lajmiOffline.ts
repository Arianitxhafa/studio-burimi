import { onlineManager } from "@tanstack/react-query";
import { AppState, Keyboard, Platform } from "react-native";
import { useSyncExternalStore } from "react";
import { eshteOnline } from "./lidhja";

// Pa internet del gjithmonë vetëm një mesazh:
// "lajm" kur humbet lidhja ose hapet aplikacioni: shirit sipër për pak sekonda;
// "veprim" kur diçka që do internet nuk u krye: karta në mes, derisa të mbyllet ose të kthehet lidhja.
export type LajmiOffline = "lajm" | "veprim" | null;

const KOHA_MS = 5000;
let lajmi: LajmiOffline = null;
let mbyllja: ReturnType<typeof setTimeout> | null = null;
const degjuesit = new Set<() => void>();

function vendos(iRi: LajmiOffline) {
  if (mbyllja) clearTimeout(mbyllja);
  mbyllja = iRi === "lajm" ? setTimeout(() => vendos(null), KOHA_MS) : null;
  if (iRi === lajmi) return;
  lajmi = iRi;
  degjuesit.forEach((degjo) => degjo());
}

// Thirret kur një veprim dështon; me internet nuk bën asgjë.
export function kujtoOffline() {
  if (eshteOnline()) return;
  Keyboard.dismiss();
  vendos("veprim");
}

export function mbyllLajminOffline() {
  vendos(null);
}

// Në server (faqet e web-it) s'ka lidhje për të dëgjuar.
if (Platform.OS !== "web" || typeof window !== "undefined") {
  onlineManager.subscribe((online) => vendos(online ? null : "lajm"));
  AppState.addEventListener("change", (gjendja) => {
    if (gjendja === "active" && !eshteOnline() && lajmi === null) vendos("lajm");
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
