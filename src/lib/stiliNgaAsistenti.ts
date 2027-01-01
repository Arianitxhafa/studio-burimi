// Stili i zgjedhur te Asistenti, derisa klienti të mbërrijë te konfirmimi i terminit. Nëpër faqet e
// rezervimit kalon vetëm çelësi: shtegu i fotos dhe teksti i lirë do të prisheshin në adresën e faqes.
export type StiliNgaAsistenti = {
  emri: string;
  kerkesa: string | null;
  // Fotoja mbetet në telefon; dërgohet vetëm kur klienti e ndez vetë te konfirmimi.
  fotoUri: string | null;
};

const stilet = new Map<string, StiliNgaAsistenti>();

export function mbajStilin(stili: StiliNgaAsistenti): string {
  const celesi = String(stilet.size + 1);
  stilet.set(celesi, stili);
  return celesi;
}

export function stiliIMbajtur(celesi: string | undefined): StiliNgaAsistenti | null {
  return (celesi && stilet.get(celesi)) || null;
}
