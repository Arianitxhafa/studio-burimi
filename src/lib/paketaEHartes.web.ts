import { Asset } from "expo-asset";

// E njëjta hartë e Mitrovicës si në telefon, por e shkarkuar nga faqja e aplikacionit. Kur nuk
// shkarkohet, kthen null dhe harta merret nga interneti.
let leximi: Promise<string | null> | null = null;

async function lexo() {
  const pergjigja = await fetch(Asset.fromModule(require("../../assets/harta/mitrovica.db")).uri);
  if (!pergjigja.ok) throw new Error(`Harta e ruajtur: ${pergjigja.status}`);
  const skedari = await pergjigja.blob();
  return new Promise<string>((po, jo) => {
    const lexuesi = new FileReader();
    lexuesi.onload = () => po(String(lexuesi.result).split(",")[1] ?? "");
    lexuesi.onerror = () => jo(lexuesi.error);
    lexuesi.readAsDataURL(skedari);
  });
}

export function paketaEHartes() {
  leximi ??= lexo().catch(() => {
    leximi = null;
    return null;
  });
  return leximi;
}
