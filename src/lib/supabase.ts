import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const celesi = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !celesi) {
  throw new Error(
    "Mungojnë EXPO_PUBLIC_SUPABASE_URL ose EXPO_PUBLIC_SUPABASE_ANON_KEY. Kopjo .env.example si .env dhe plotësoje.",
  );
}

// Me internet të dobët një kërkesë mund të mbetet pa përgjigje pa fund: lista rrinte bosh dhe as
// rifreskimi me gisht s'e zëvendësonte. Pas këtij afati quhet e dështuar dhe provohet sërish vetë.
// Fotot dhe funksionet (AI, email) zgjasin më shumë dhe nuk preken.
const AFATI_MS = { rest: 12_000, auth: 20_000 };

const fetchMeAfat: typeof fetch = async (kerkesa, opsionet) => {
  const adresa = typeof kerkesa === "string" ? kerkesa : kerkesa instanceof URL ? kerkesa.href : kerkesa.url;
  const pjesa = /\/(rest|auth)\/v1\//.exec(adresa)?.[1] as keyof typeof AFATI_MS | undefined;
  if (!pjesa) return fetch(kerkesa, opsionet);

  const ndalimi = new AbortController();
  let skadoi = false;
  const ora = setTimeout(() => {
    skadoi = true;
    ndalimi.abort();
  }, AFATI_MS[pjesa]);
  const iThirresit = opsionet?.signal;
  const ndalo = () => ndalimi.abort();
  if (iThirresit?.aborted) ndalo();
  iThirresit?.addEventListener("abort", ndalo);
  try {
    return await fetch(kerkesa, { ...opsionet, signal: ndalimi.signal });
  } catch (gabimi) {
    // I njëjti gabim si pa internet, që rezervimi të ruhet në telefon dhe jo të quhet i refuzuar.
    throw skadoi ? new TypeError("Network request failed") : gabimi;
  } finally {
    clearTimeout(ora);
    iThirresit?.removeEventListener("abort", ndalo);
  }
};

export const supabase = createClient(url, celesi, {
  global: { fetch: fetchMeAfat },
  auth: {
    // Në web gjatë renderimit në server nuk ka `window`, ndaj sesioni ruhet vetëm në pajisje/shfletues.
    storage: Platform.OS === "web" && typeof window === "undefined" ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Supabase rekomandon ta ndalojë rifreskimin e token-it kur aplikacioni është në sfond.
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (gjendja) => {
    if (gjendja === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
