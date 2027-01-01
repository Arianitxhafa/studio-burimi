import { useReducedMotion, type CSSAnimationProperties } from "react-native-reanimated";

// Vetëm këto tri lëvizje, secila me një arsye. Listat, orët dhe skedat hapen pa lëvizje.
const LEVIZJET = {
  // Kartat gri gjatë ngarkimit: tregon se po punohet.
  ndricimi: {
    animationName: { from: { opacity: 1 }, to: { opacity: 0.45 } },
    animationDuration: 700,
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
    animationDirection: "alternate",
  },
  // Fleta pas anulimit: ngrihet nga poshtë mbi faqe.
  ngaPoshte: {
    animationName: { from: { transform: [{ translateY: "100%" }] }, to: { transform: [{ translateY: "0%" }] } },
    animationDuration: 300,
    animationTimingFunction: "ease-out",
    animationFillMode: "both",
  },
  // ✓ pas rezervimit, një herë.
  shfaqja: {
    animationName: {
      from: { opacity: 0, transform: [{ scale: 0.9 }] },
      to: { opacity: 1, transform: [{ scale: 1 }] },
    },
    animationDuration: 300,
    animationDelay: 150,
    animationTimingFunction: "ease-out",
    animationFillMode: "both",
  },
} satisfies Record<string, CSSAnimationProperties>;

// null kur telefoni kërkon më pak lëvizje: pamja del menjëherë e plotë.
export function useLevizja(emri: keyof typeof LEVIZJET): CSSAnimationProperties | null {
  return useReducedMotion() ? null : LEVIZJET[emri];
}
