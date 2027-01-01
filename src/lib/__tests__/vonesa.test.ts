import { expect, test } from "@jest/globals";
import { mundTeVonohet, oraPasMinutave, vonesaAktive } from "../vonesa";
import type { ShtesatETerminit } from "../tipet";

const fillon = "2027-01-05T16:00:00+00:00";
const shtesat = (ndryshimet: Partial<ShtesatETerminit>): ShtesatETerminit => ({
  id: "a",
  stili_emri: null,
  stili_kerkesa: null,
  arsyeja_e_anulimit: null,
  vonesa_min: 15,
  vonesa_per: "2027-01-05T16:00:00Z",
  ...ndryshimet,
});

test("vonesa vlen vetëm për orën për të cilën u njoftua", () => {
  expect(vonesaAktive(shtesat({}), fillon)).toBe(15);
  expect(vonesaAktive(shtesat({}), "2027-01-05T17:00:00+00:00")).toBeNull();
  expect(vonesaAktive(shtesat({ vonesa_min: null, vonesa_per: null }), fillon)).toBeNull();
  expect(vonesaAktive(undefined, fillon)).toBeNull();
});

test("ora e pritshme kalon orën dhe mesnatën", () => {
  expect(oraPasMinutave("17:00", 15)).toBe("17:15");
  expect(oraPasMinutave("16:50", 15)).toBe("17:05");
  expect(oraPasMinutave("23:50", 20)).toBe("00:10");
});

test("vonesa njoftohet vetëm afër orës së terminit", () => {
  const t = Date.parse(fillon);
  expect(mundTeVonohet(fillon, t - 11 * 3_600_000)).toBe(true);
  expect(mundTeVonohet(fillon, t - 13 * 3_600_000)).toBe(false);
  expect(mundTeVonohet(fillon, t + 20 * 60_000)).toBe(true);
  expect(mundTeVonohet(fillon, t + 31 * 60_000)).toBe(false);
});
