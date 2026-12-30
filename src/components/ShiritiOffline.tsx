import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStilet } from "../context/TemaContext";
import { useLajmiOffline } from "../lib/lajmiOffline";
import { hapesira, shkronjat } from "../theme";
import Ikona, { ikonat } from "./Ikona";

// Shirit sipër për pak sekonda kur telefoni s'ka internet: aplikacioni tregon të dhënat e ruajtura.
// Del përsëri kur provohet diçka që do internet (rezervim, porosi, ndryshim).
export default function ShiritiOffline() {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const lajmi = useLajmiOffline();
  if (!lajmi) return null;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      pointerEvents="none"
      style={[styles.shiriti, { paddingTop: insets.top + 4 }]}
    >
      <View style={styles.rreshti}>
        <Ikona emri={ikonat.gabim} madhesia={14} ngjyra="#FFFFFF" />
        <Text style={styles.teksti} numberOfLines={2}>
          {t(lajmi === "veprim" ? "offline.duhetInterneti" : "offline.shiriti")}
        </Text>
      </View>
    </View>
  );
}

const krijoStilet = () =>
  StyleSheet.create({
    shiriti: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      zIndex: 1000,
      // E njëjta në të dy pamjet: "rrezik" i pamjes së errët është shumë i çelët për tekst të bardhë.
      backgroundColor: "#C8232B",
      paddingBottom: 6,
      paddingHorizontal: hapesira.lg,
    },
    rreshti: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    teksti: {
      ...shkronjat.etiketeBold,
      color: "#FFFFFF",
      fontSize: 13,
      textAlign: "center",
    },
  });
