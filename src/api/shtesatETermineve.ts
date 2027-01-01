import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import type { ArsyejaEAnulimit, ShtesatETerminit } from "../lib/tipet";

const CELESI = "shtesat-e-termineve";

// Stili nga Asistenti, arsyeja e anulimit dhe vonesa. Lexohen veç nga lista e termineve: kur mungojnë
// (baza ende pa migrimin 20270101100000) termini shfaqet njësoj, vetëm pa to. RLS lejon klientin dhe stafin.
export function useShtesatETerminit(idte: string[]) {
  return useQuery({
    queryKey: [CELESI, ...idte],
    staleTime: 15_000,
    retry: false,
    enabled: idte.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("terminet")
        .select("id, stili_emri, stili_kerkesa, arsyeja_e_anulimit, vonesa_min, vonesa_per")
        .in("id", idte);
      if (error) throw error;
      return (data ?? []) as ShtesatETerminit[];
    },
    // Një vizitë me disa shërbime ka disa rreshta: merret e para vlerë e plotësuar.
    select: (rreshtat): ShtesatETerminit | undefined =>
      rreshtat.length === 0
        ? undefined
        : {
            id: idte[0],
            stili_emri: rreshtat.find((r) => r.stili_emri)?.stili_emri ?? null,
            stili_kerkesa: rreshtat.find((r) => r.stili_emri)?.stili_kerkesa ?? null,
            arsyeja_e_anulimit: rreshtat.find((r) => r.arsyeja_e_anulimit)?.arsyeja_e_anulimit ?? null,
            vonesa_min: rreshtat.find((r) => r.vonesa_min)?.vonesa_min ?? null,
            vonesa_per: rreshtat.find((r) => r.vonesa_min)?.vonesa_per ?? null,
          },
  });
}

export function useVendosArsyen() {
  return useMutation({
    mutationFn: async ({ terminiId, arsyeja }: { terminiId: string; arsyeja: ArsyejaEAnulimit }) => {
      const { error } = await supabase.rpc("vendos_arsyen_e_anulimit", {
        p_termini_id: terminiId,
        p_arsyeja: arsyeja,
      });
      if (error) throw error;
    },
  });
}

export type PergjigjaEVoneses = "derguar" | "pa_njoftime" | "njejte";

// Stafi: 10, 15, 20 ose 30 minuta; 0 e heq vonesën. Njoftimin te klienti e dërgon serveri.
export function useNjoftoVonesen() {
  const klienti = useQueryClient();
  return useMutation({
    mutationFn: async ({ terminiId, minutat }: { terminiId: string; minutat: number }) => {
      const { data, error } = await supabase.rpc("njofto_vonesen", {
        p_termini_id: terminiId,
        p_minuta: minutat,
      });
      if (error) throw error;
      return data as PergjigjaEVoneses;
    },
    onSettled: () => klienti.invalidateQueries({ queryKey: [CELESI] }),
  });
}
