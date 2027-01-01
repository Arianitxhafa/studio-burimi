import type { ShtesatETerminit } from "./tipet";

export const MINUTAT_E_VONESES = [10, 15, 20, 30] as const;

// Sa minuta vonesë vlejnë për këtë orë. Kur termini zhvendoset, vonesa e njoftuar më parë bie.
export function vonesaAktive(shtesat: ShtesatETerminit | undefined, fillonMe: string): number | null {
  if (!shtesat?.vonesa_min || !shtesat.vonesa_per) return null;
  return Date.parse(shtesat.vonesa_per) === Date.parse(fillonMe) ? shtesat.vonesa_min : null;
}

// Si te serveri (njofto_vonesen): deri 12 orë para terminit dhe deri 30 minuta pas fillimit.
export function mundTeVonohet(fillonMe: string, tani: number): boolean {
  const fillimi = Date.parse(fillonMe);
  return fillimi <= tani + 12 * 3_600_000 && fillimi >= tani - 30 * 60_000;
}

// "16:50" + 15 = "17:05", në orën e Studios.
export function oraPasMinutave(ora: string, minutat: number): string {
  const [h, m] = ora.split(":").map(Number);
  const gjithsej = (h * 60 + m + minutat) % 1440;
  return `${String(Math.floor(gjithsej / 60)).padStart(2, "0")}:${String(gjithsej % 60).padStart(2, "0")}`;
}
