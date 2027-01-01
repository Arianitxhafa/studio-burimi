import { useLocalSearchParams } from "expo-router";
import ListaEBerbereve from "../../components/ListaEBerbereve";

// "Rezervo" te faqja e Studios: lista e berberëve hapet mbi faqen, pa kaluar te tab-i Rezervo.
export default function BerberetNgaStudio() {
  // Nga Asistenti: stili dhe shërbimi i sugjeruar vazhdojnë te berberi i zgjedhur.
  const { stili, sherbimet } = useLocalSearchParams<{ stili?: string; sherbimet?: string }>();
  return <ListaEBerbereve meKartenEStudios={false} nenStatusBar={false} stili={stili} sherbimet={sherbimet} />;
}
