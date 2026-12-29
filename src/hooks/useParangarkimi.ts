import { useLokali } from "../api/lokalet";
import { useOrari } from "../api/orari";
import { useSherbimet } from "../api/sherbimet";
import { useStafi } from "../api/stafi";
import { useTerminetEMia } from "../api/terminet";
import { useVleresimetNgaGoogle } from "../api/vleresimet";
import { STUDIO_ID } from "../lib/studio";

// Të dhënat që duan faqet e para merren që nën splash screen, njëkohësisht me rolin e llogarisë.
export function useParangarkimi() {
  useLokali(STUDIO_ID);
  useSherbimet(STUDIO_ID);
  useOrari(STUDIO_ID);
  useStafi(STUDIO_ID);
  useVleresimetNgaGoogle(STUDIO_ID);
  useTerminetEMia();
}
