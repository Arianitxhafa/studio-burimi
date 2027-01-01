import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useStilet } from "../context/TemaContext";
import { useLevizja } from "../lib/levizjet";
import { hapesira, rrezja, type Ngjyrat } from "../theme";

// Forma e kartave të termineve derisa të vijnë të dhënat, në vend të një ekrani bosh.
export default function SkeletiITermineve() {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const ndricimi = useLevizja("ndricimi");
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t("terminetEMia.dukeNgarkuar")} style={styles.lista}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={styles.karta}>
          <Animated.View style={[styles.brenda, ndricimi]}>
            <View style={styles.koka}>
              <View style={styles.logo} />
              <View style={styles.rreshtat}>
                <View style={[styles.rreshti, { width: "64%" }]} />
                <View style={[styles.rreshti, styles.rreshtiIVogel, { width: "44%" }]} />
              </View>
              <View style={styles.statusi} />
            </View>
            <View style={styles.koha} />
            <View style={styles.butonat}>
              <View style={styles.butoni} />
              <View style={styles.butoni} />
            </View>
          </Animated.View>
        </View>
      ))}
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) => {
  const forma = { backgroundColor: ngjyrat.siperfaqja2 };
  return StyleSheet.create({
    lista: {
      gap: hapesira.md,
    },
    karta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      padding: hapesira.lg,
    },
    brenda: {
      gap: hapesira.md,
    },
    koka: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    logo: {
      ...forma,
      width: 44,
      height: 44,
      borderRadius: 22,
    },
    rreshtat: {
      flex: 1,
      gap: 8,
    },
    rreshti: {
      ...forma,
      height: 15,
      borderRadius: 8,
    },
    rreshtiIVogel: {
      height: 12,
    },
    statusi: {
      ...forma,
      width: 84,
      height: 26,
      borderRadius: 13,
    },
    koha: {
      ...forma,
      height: 40,
      borderRadius: rrezja.md,
    },
    butonat: {
      flexDirection: "row",
      gap: hapesira.sm,
    },
    butoni: {
      ...forma,
      flex: 1,
      height: 50,
      borderRadius: rrezja.md,
    },
  });
};
