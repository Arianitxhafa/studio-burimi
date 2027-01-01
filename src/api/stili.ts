import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ngarkoNeStorage, type Fotoja } from "../lib/fotot";
import type { StiliNgaAsistenti } from "../lib/stiliNgaAsistenti";
import { supabase } from "../lib/supabase";

const BUCKET = "stilet";

// Pas rezervimit: fotoja ngarkohet në dosjen e klientit dhe lidhet me terminin.
export async function bashkangjitFotonEStilit(terminiId: string, klientiId: string, foto: Fotoja) {
  const shtegu = await ngarkoNeStorage(BUCKET, klientiId, foto);
  const { error } = await supabase.rpc("vendos_foton_e_stilit", { p_termini_id: terminiId, p_shtegu: shtegu });
  if (error) throw error;
}

// Stili nga Asistenti i bashkohet terminit të sapo rezervuar. `fotoUri` është null kur klienti s'e lejoi.
export async function dergoStilin(terminiId: string, klientiId: string, stili: StiliNgaAsistenti) {
  const { error } = await supabase.rpc("vendos_stilin", {
    p_termini_id: terminiId,
    p_emri: stili.emri,
    p_kerkesa: stili.kerkesa,
  });
  if (error) throw error;
  if (stili.fotoUri) {
    await bashkangjitFotonEStilit(terminiId, klientiId, { uri: stili.fotoUri, mimeType: "image/jpeg" });
  }
}

export function useDergoStilin() {
  const klienti = useQueryClient();
  return useMutation({
    // Dështimi tregohet te ekrani i rezervimit, me "Provo përsëri".
    meta: { ruhetPaInternet: true },
    mutationFn: (p: { terminiId: string; klientiId: string; stili: StiliNgaAsistenti }) =>
      dergoStilin(p.terminiId, p.klientiId, p.stili),
    onSettled: () => klienti.invalidateQueries({ queryKey: ["shtesat-e-termineve"] }),
  });
}

// Bucket-i është privat: stafi merr një lidhje të përkohshme (1 orë).
export function useFotoEStilit(shtegu: string | null | undefined) {
  return useQuery({
    queryKey: ["foto-e-stilit", shtegu],
    enabled: Boolean(shtegu),
    staleTime: 50 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(shtegu!, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}
