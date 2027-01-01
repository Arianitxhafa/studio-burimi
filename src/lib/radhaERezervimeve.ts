// Rezervimi i bërë pa internet pret në telefon derisa ta marrë serveri. Rregullat pa rrjet dhe pa React,
// që të provohen veç (shih __tests__/radhaERezervimeve.test.ts).

import type { StiliNgaAsistenti } from "./stiliNgaAsistenti";

export type RezervimiNePritje = {
  id: string;
  perdoruesiId: string;
  berberiId: string;
  berberiEmri: string;
  sherbimet: string[];
  data: string;
  ora: string;
  fillonMe: string;
  cmimiCenta: number;
  // Stili nga Asistenti, kur rezervimi nisi aty.
  stili?: StiliNgaAsistenti | null;
  // null sa pret internetin; ndryshe arsyeja pse serveri nuk e pranoi (TT001 ...) ose KALOI.
  refuzimi: string | null;
};

// Koha e terminit kaloi para se të kthehej interneti.
export const KALOI = "KALOI";

// Serveri nuk pranon rezervim më vonë se 15 minuta para orës (rezervo_me_sherbime).
const PARAPRAKISHT_MS = 15 * 60_000;
const RUHET_PAS_ORES_MS = 24 * 60 * 60_000;

export function eshteVone(fillonMe: string, tani: number): boolean {
  return Date.parse(fillonMe) < tani + PARAPRAKISHT_MS;
}

// Vetëm përgjigjja e rregullave të rezervimit është përfundimtare. Gabimet e rrjetit dhe të sesionit
// (pa kod, PGRST..., 42501) kalojnë vetë, ndaj rezervimi mbetet në radhë.
export function eshteRefuzim(kodi: string | null | undefined): boolean {
  return /^(TT|22|23|P0)/.test(kodi ?? "");
}

// Kërkesa mund të ketë arritur edhe kur përgjigjja humbi rrugës: termini është tashmë në server.
export function gjejTeDerguarin<T extends { berberi_id: string; fillon_me: string; statusi: string }>(
  terminet: T[],
  r: Pick<RezervimiNePritje, "berberiId" | "fillonMe">,
): T | undefined {
  return terminet
    .filter(
      (x) =>
        x.berberi_id === r.berberiId &&
        Date.parse(x.fillon_me) === Date.parse(r.fillonMe) &&
        (x.statusi === "ne_pritje" || x.statusi === "konfirmuar"),
    )[0];
}

// Të vjetrat nuk mbahen: një ditë pas orës së terminit s'kanë më vlerë për askënd.
export function pastroTeVjetrat(radha: RezervimiNePritje[], tani: number): RezervimiNePritje[] {
  return radha.filter((r) => Date.parse(r.fillonMe) + RUHET_PAS_ORES_MS > tani);
}

export function nePritjeNeDite(radha: RezervimiNePritje[], data: string): RezervimiNePritje | undefined {
  return radha.find((r) => r.data === data && r.refuzimi === null);
}
