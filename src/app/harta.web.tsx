import { useTranslation } from "react-i18next";
import { Linking, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLokali } from "../api/lokalet";
import Butoni from "../components/Butoni";
import { ButoniKthehu } from "../components/ButoniKthehu";
import Ikona, { ikonat } from "../components/Ikona";
import { useStilet, useTema } from "../context/TemaContext";
import { STUDIO_ID } from "../lib/studio";
import { hapesira, shkronjat, type Ngjyrat } from "../theme";

// Faqja e hartës hapet në WebView, që nuk punon në web: aty rruga hapet te Google Maps.
export default function Harta() {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const studio = useLokali(STUDIO_ID).data;
  return (
    <View style={styles.container}>
      <View style={[styles.kthehu, { top: insets.top + 2 }]}>
        <ButoniKthehu />
      </View>
      <Ikona emri={ikonat.harta} madhesia={36} ngjyra={ngjyrat.ari} />
      <Text style={styles.titulli}>{t("harta.webTitulli")}</Text>
      <Text style={styles.teksti}>{t("harta.webTeksti")}</Text>
      {studio && (
        <Butoni
          titulli={t("harta.webHap")}
          ikona={ikonat.harta}
          onPress={() =>
            void Linking.openURL(
              `https://www.google.com/maps/dir/?api=1&destination=${studio.lat},${studio.lng}`,
            )
          }
          style={styles.butoni}
        />
      )}
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: hapesira.md,
      padding: hapesira.xl,
      backgroundColor: ngjyrat.sfondi,
    },
    kthehu: {
      position: "absolute",
      left: hapesira.md,
    },
    titulli: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 24,
      textAlign: "center",
    },
    teksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 16,
      textAlign: "center",
      maxWidth: 420,
    },
    butoni: {
      alignSelf: "stretch",
      maxWidth: 420,
    },
  });
