import { useMutation } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";

// "Koha për një rifreskim?", 3 javë pas vizitës së fundit: e dërgon serveri, vetëm kur është ndezur këtu.
export function useKujtesaERifreskimit() {
  const { profili, rifreskoProfilin } = useAuth();
  const ruaj = useMutation({
    mutationFn: async (po: boolean) => {
      const { error } = await supabase
        .from("profilet")
        .update({ kujtesa_rifreskimit: po })
        .eq("id", profili!.id);
      if (error) throw error;
      await rifreskoProfilin();
    },
  });
  const neServer = profili?.kujtesa_rifreskimit;
  return {
    iDisponueshem: neServer !== undefined,
    // Derisa profili të rilexohet, çelësi tregon zgjedhjen e fundit.
    ndezur: ruaj.isPending || ruaj.isSuccess ? ruaj.variables : (neServer ?? false),
    ndrysho: (po: boolean, kurDeshton: () => void) => ruaj.mutate(po, { onError: kurDeshton }),
  };
}
