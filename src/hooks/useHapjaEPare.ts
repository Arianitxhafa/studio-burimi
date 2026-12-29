import { useEffect, useState } from "react";

type Pyetja = { isLoading: boolean; failureCount: number };

// Sa priten më së shumti pjesët dytësore kur interneti është i dobët.
const PRITJA_E_DYTESOREVE = 3000;

// true derisa faqja të ketë të gjitha të dhënat për hapjen e parë: ekrani tregon vetëm ngarkimin dhe
// pastaj del i plotë, pa pjesë që shfaqen me vonesë, lëvizin ose thonë përkohësisht diçka të pasaktë.
// `dytesore` janë pjesët pa të cilat faqja punon: kur dështojnë një herë ose vonohen, faqja nuk i pret.
// Pa internet (kërkesa në pritje) `isLoading` është false, ndaj faqja hapet me atë që ka. Pasi hapet,
// nuk mbyllet më: ndërrimi i ditës ose i filtrit ngarkon vetëm pjesën e vet.
export function useHapjaEPare(kryesore: Pyetja[], dytesore: Pyetja[] = []): boolean {
  const [uHap, setUHap] = useState(false);
  const [uVonuan, setUVonuan] = useState(false);
  const pret =
    kryesore.some((p) => p.isLoading) ||
    (!uVonuan && dytesore.some((p) => p.isLoading && p.failureCount === 0));
  if (!uHap && !pret) setUHap(true);

  useEffect(() => {
    if (uHap) return;
    const k = setTimeout(() => setUVonuan(true), PRITJA_E_DYTESOREVE);
    return () => clearTimeout(k);
  }, [uHap]);

  return !uHap && pret;
}
