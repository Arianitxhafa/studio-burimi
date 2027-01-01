import AsyncStorage from "@react-native-async-storage/async-storage";
import { onlineManager, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { eshteOnline } from "../lib/lidhja";
import { dergoNjoftimin } from "../lib/njoftimetPush";
import {
  eshteRefuzim,
  eshteVone,
  gjejTeDerguarin,
  KALOI,
  pastroTeVjetrat,
  type RezervimiNePritje,
} from "../lib/radhaERezervimeve";
import { supabase } from "../lib/supabase";
import type { TerminiIKlientit } from "../lib/tipet";
import { dergoKonfirmimin } from "./konfirmimet";
import { dergoStilin } from "./stili";

// Rezervimet e bëra pa internet: ruhen në telefon dhe dërgohen vetë kur kthehet lidhja. Derisa t'i marrë
// serveri nuk janë termine, ndaj shfaqen veç si "Pret internetin".
const CELESI = "studioburimi.rezervimetNePritje";
// Lidhja mund të duket e mirë pa e arritur serverin, ndaj provohet sërish derisa të zbrazet radha.
const PROVOHET_CDO_MS = 30_000;

let radha: RezervimiNePritje[] = [];
let leximi: Promise<void> | null = null;
let poDergohet = false;
const degjuesit = new Set<() => void>();

function ndrysho(eRe: RezervimiNePritje[]) {
  radha = eRe;
  degjuesit.forEach((degjo) => degjo());
}

// Lexohet një herë; çdo shkrim e pret, që të mos mbulohet ajo që ishte ruajtur.
function lexo(): Promise<void> {
  leximi ??= AsyncStorage.getItem(CELESI)
    .then((teksti) => {
      const teRuajturat = JSON.parse(teksti ?? "[]") as RezervimiNePritje[];
      if (Array.isArray(teRuajturat)) ndrysho(pastroTeVjetrat(teRuajturat, Date.now()));
    })
    .catch(() => {});
  return leximi;
}

async function shkruaj(eRe: (tani: RezervimiNePritje[]) => RezervimiNePritje[]) {
  await lexo();
  const para = radha;
  ndrysho(eRe(radha));
  try {
    await AsyncStorage.setItem(CELESI, JSON.stringify(radha));
  } catch (gabimi) {
    ndrysho(para);
    throw gabimi;
  }
}

// Kthehet vetëm pasi është ruajtur vërtet në telefon.
export async function ruajNePritje(r: Omit<RezervimiNePritje, "id" | "refuzimi">) {
  const id = `${r.perdoruesiId}-${r.fillonMe}`;
  await shkruaj((tani) => [
    // Një rezervim në ditë: i riu zëvendëson atë të refuzuar të së njëjtës ditë.
    ...tani.filter((x) => x.perdoruesiId !== r.perdoruesiId || x.data !== r.data),
    { ...r, id, refuzimi: null },
  ]);
}

export async function hiqNgaRadha(id: string) {
  await shkruaj((tani) => tani.filter((x) => x.id !== id)).catch(() => {});
}

export async function hiqTeRefuzuarat(perdoruesiId: string, data: string) {
  await shkruaj((tani) =>
    tani.filter((x) => x.perdoruesiId !== perdoruesiId || x.data !== data || x.refuzimi === null),
  ).catch(() => {});
}

export function useRezervimetNePritje(perdoruesiId: string | undefined): RezervimiNePritje[] {
  const teGjitha = useSyncExternalStore(
    (ndryshim) => {
      degjuesit.add(ndryshim);
      void lexo();
      return () => degjuesit.delete(ndryshim);
    },
    () => radha,
    () => radha,
  );
  return useMemo(() => teGjitha.filter((r) => r.perdoruesiId === perdoruesiId), [teGjitha, perdoruesiId]);
}

type Perfundimi = (r: RezervimiNePritje, refuzimi: string | null) => void;

async function dergo(r: RezervimiNePritje): Promise<{ id?: string; refuzimi?: string }> {
  if (!eshteVone(r.fillonMe, Date.now())) {
    const { data, error } = await supabase.rpc("rezervo_me_sherbime", {
      p_berberi_id: r.berberiId,
      p_sherbimet: r.sherbimet,
      p_fillon_me: r.fillonMe,
      p_shenime: null,
    });
    if (!error) return { id: data as string };
    if (!eshteRefuzim(error.code)) return {};
    const iDerguar = await gjejNeServer(r);
    if (iDerguar === undefined) return {};
    return iDerguar ? { id: iDerguar } : { refuzimi: error.code };
  }
  const iDerguar = await gjejNeServer(r);
  if (iDerguar === undefined) return {};
  return iDerguar ? { id: iDerguar } : { refuzimi: KALOI };
}

// undefined kur serveri s'u arrit: atëherë nuk vendoset ende asgjë.
async function gjejNeServer(r: RezervimiNePritje): Promise<string | null | undefined> {
  const { data, error } = await supabase.rpc("terminet_e_mia");
  if (error) return undefined;
  return gjejTeDerguarin((data ?? []) as TerminiIKlientit[], r)?.id ?? null;
}

async function dergoRadhen(klienti: QueryClient, perdoruesiId: string, perfundimi: Perfundimi) {
  await lexo();
  if (poDergohet || !eshteOnline()) return;
  poDergohet = true;
  try {
    for (const r of radha.filter((x) => x.perdoruesiId === perdoruesiId && x.refuzimi === null)) {
      // Klienti mund ta ketë hequr ndërkohë, ose të ketë dalë nga llogaria.
      if (!radha.some((x) => x.id === r.id)) continue;
      const { data } = await supabase.auth.getSession();
      if (data.session?.user.id !== perdoruesiId) return;
      const { id, refuzimi } = await dergo(r);
      if (id) {
        // Rezervimi vlen edhe kur stili s'u dërgua dot.
        if (r.stili) await dergoStilin(id, perdoruesiId, r.stili).catch(() => {});
        dergoKonfirmimin("termin", id);
        dergoNjoftimin("kerkese", id);
        await hiqNgaRadha(r.id);
        perfundimi(r, null);
      } else if (refuzimi) {
        await shkruaj((tani) => tani.map((x) => (x.id === r.id ? { ...x, refuzimi } : x))).catch(() => {});
        perfundimi(r, refuzimi);
      } else {
        continue;
      }
      void klienti.invalidateQueries({ queryKey: ["oraret-e-berberit"] });
      void klienti.invalidateQueries({ queryKey: ["terminet-e-mia"] });
    }
  } catch {
    // Mbetet në radhë për herën tjetër.
  } finally {
    poDergohet = false;
  }
}

// Thirret një herë, te _layout i klientit: dërgon kur hapet aplikacioni, kur kthehet lidhja ose kur
// klienti kthehet nga sfondi.
export function useDergoRezervimetNePritje(perdoruesiId: string | undefined, perfundimi: Perfundimi) {
  const klienti = useQueryClient();
  const presin = useRezervimetNePritje(perdoruesiId).some((r) => r.refuzimi === null);
  const perfundimiIFundit = useRef(perfundimi);
  useEffect(() => {
    perfundimiIFundit.current = perfundimi;
  }, [perfundimi]);

  useEffect(() => {
    if (!perdoruesiId || !presin) return;
    const provo = () => void dergoRadhen(klienti, perdoruesiId, (r, x) => perfundimiIFundit.current(r, x));
    provo();
    const largoLidhjen = onlineManager.subscribe((online) => {
      if (online) provo();
    });
    const abonimi = AppState.addEventListener("change", (gjendja) => {
      if (gjendja === "active") provo();
    });
    const ora = setInterval(provo, PROVOHET_CDO_MS);
    return () => {
      largoLidhjen();
      abonimi.remove();
      clearInterval(ora);
    };
  }, [klienti, perdoruesiId, presin]);
}
