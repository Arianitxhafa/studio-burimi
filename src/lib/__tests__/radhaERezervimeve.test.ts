import { describe, expect, it } from "@jest/globals";
import {
  eshteRefuzim,
  eshteVone,
  gjejTeDerguarin,
  nePritjeNeDite,
  pastroTeVjetrat,
  type RezervimiNePritje,
} from "../radhaERezervimeve";

const TANI = Date.parse("2027-01-10T10:00:00Z");
const r: RezervimiNePritje = {
  id: "a",
  perdoruesiId: "p",
  berberiId: "b",
  berberiEmri: "Bujar",
  sherbimet: ["s"],
  data: "2027-01-10",
  ora: "13:00",
  fillonMe: "2027-01-10T12:00:00Z",
  cmimiCenta: 500,
  refuzimi: null,
};

describe("radha e rezervimeve pa internet", () => {
  it("vetëm rregullat e rezervimit e refuzojnë; rrjeti dhe sesioni provohen përsëri", () => {
    for (const kodi of ["TT001", "TT013", "23505"]) expect(eshteRefuzim(kodi)).toBe(true);
    for (const kodi of ["", undefined, null, "PGRST301", "42501"]) expect(eshteRefuzim(kodi)).toBe(false);
  });

  it("nuk dërgohet më pak se 15 minuta para orës", () => {
    expect(eshteVone(r.fillonMe, TANI)).toBe(false);
    expect(eshteVone("2027-01-10T10:14:00Z", TANI)).toBe(true);
  });

  it("e njeh terminin që serveri e mori pa arritur përgjigjja", () => {
    const x = { berberi_id: "b", fillon_me: "2027-01-10T12:00:00+00:00", statusi: "ne_pritje" };
    expect(gjejTeDerguarin([x], r)).toBe(x);
    expect(gjejTeDerguarin([{ ...x, statusi: "anuluar" }], r)).toBeUndefined();
    expect(gjejTeDerguarin([{ ...x, berberi_id: "c" }], r)).toBeUndefined();
  });

  it("hiqen vetëm ato që kanë kaluar prej një dite", () => {
    expect(pastroTeVjetrat([r], TANI)).toHaveLength(1);
    expect(pastroTeVjetrat([r], TANI + 27 * 60 * 60_000)).toHaveLength(0);
  });

  it("dita është e zënë vetëm nga rezervimi që ende pret", () => {
    expect(nePritjeNeDite([r], r.data)).toBe(r);
    expect(nePritjeNeDite([{ ...r, refuzimi: "TT001" }], r.data)).toBeUndefined();
  });
});
