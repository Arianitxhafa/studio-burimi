import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BackHandler, Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FullWindowOverlay } from "react-native-screens";
import { useStilet } from "../context/TemaContext";
import { mbyllLajminOffline, perseritVeprimin, useLajmiOffline } from "../lib/lajmiOffline";
import { kontrolloLidhjen, useEshteOnline } from "../lib/lidhja";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import Butoni from "./Butoni";
import Ikona, { ikonat } from "./Ikona";

// Njoftimi i vetëm për mungesën e internetit: shirit i shkurtër sipër kur humbet lidhja, ose kartë
// në mes të ekranit kur një veprim (rezervim, porosi, ndryshim) nuk u krye.
export default function NjoftimiOffline() {
  const lajmi = useLajmiOffline();
  if (!lajmi) return null;
  const permbajtja = lajmi === "veprim" ? <Karta /> : <Shiriti />;
  // Në iOS faqet modale (shporta, rezervimi) dalin mbi rrënjën e aplikacionit; kjo del mbi to.
  return Platform.OS === "ios" ? <FullWindowOverlay>{permbajtja}</FullWindowOverlay> : permbajtja;
}

// Sa zgjat së paku kontrolli i lidhjes, që prekja të ketë përgjigje të dukshme.
const KONTROLLI_MS = 600;

// "Provo përsëri" kontrollon lidhjen dhe e kryen vetë veprimin që dështoi, pa e nisur nga fillimi.
function Karta() {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const online = useEshteOnline();
  const [kontrollon, setKontrollon] = useState(false);
  const [endePa, setEndePa] = useState(false);

  async function provo() {
    setKontrollon(true);
    const [kaLidhje] = await Promise.all([
      kontrolloLidhjen(),
      new Promise((vazhdo) => setTimeout(vazhdo, online ? 0 : KONTROLLI_MS)),
    ]);
    setKontrollon(false);
    if (kaLidhje) perseritVeprimin();
    else setEndePa(true);
  }

  // Butoni "prapa" i Android-it mbyll kartën, jo faqen poshtë saj.
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const abonimi = BackHandler.addEventListener("hardwareBackPress", () => {
      mbyllLajminOffline();
      return true;
    });
    return () => abonimi.remove();
  }, []);

  return (
    <View style={styles.mbulesa} accessibilityViewIsModal>
      <View style={styles.karta} accessibilityRole="alert" accessibilityLiveRegion="assertive">
        <View style={[styles.rrethi, online && styles.rrethiOnline]}>
          <Ikona emri={online ? ikonat.konfirmo : ikonat.gabim} madhesia={26} ngjyra="#FFFFFF" />
        </View>
        <Text style={styles.titulli}>{t(online ? "offline.uKthye" : "offline.titulli")}</Text>
        <Text style={styles.mesazhi}>
          {t(online ? "offline.uKthyeMesazhi" : endePa ? "offline.endePa" : "offline.mesazhi")}
        </Text>
        <View style={styles.butonat}>
          <Butoni
            titulli={t("offline.provoPerseri")}
            ikona={ikonat.kthe}
            ngarkohet={kontrollon}
            onPress={() => void provo()}
          />
          <Butoni titulli={t("pergjithshme.mbyll")} varianti="dytesor" onPress={mbyllLajminOffline} />
        </View>
      </View>
    </View>
  );
}

function Shiriti() {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      pointerEvents="none"
      style={[styles.shiriti, { paddingTop: insets.top + 4 }]}
    >
      <Ikona emri={ikonat.gabim} madhesia={14} ngjyra="#FFFFFF" />
      <Text style={styles.shiritiTeksti} numberOfLines={2}>
        {t("offline.shiriti")}
      </Text>
    </View>
  );
}

// E njëjta e kuqe në të dy pamjet: "rrezik" i pamjes së errët është shumë i çelët për tekst të bardhë.
const E_KUQJA = "#C8232B";

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    mbulesa: {
      ...StyleSheet.absoluteFill,
      zIndex: 1000,
      backgroundColor: ngjyrat.mbulesa,
      alignItems: "center",
      justifyContent: "center",
      padding: hapesira.xl,
    },
    karta: {
      width: "100%",
      maxWidth: 360,
      alignItems: "center",
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      padding: hapesira.xl,
    },
    rrethi: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: E_KUQJA,
      marginBottom: hapesira.lg,
    },
    titulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 20,
      textAlign: "center",
      marginBottom: hapesira.sm,
    },
    mesazhi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      lineHeight: 22,
      textAlign: "center",
      marginBottom: hapesira.xl,
    },
    rrethiOnline: {
      backgroundColor: "#1E7D3C",
    },
    butonat: {
      alignSelf: "stretch",
      gap: hapesira.sm,
    },
    shiriti: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      zIndex: 1000,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: E_KUQJA,
      paddingBottom: 6,
      paddingHorizontal: hapesira.lg,
    },
    shiritiTeksti: {
      ...shkronjat.etiketeBold,
      flexShrink: 1,
      color: "#FFFFFF",
      fontSize: 13,
      textAlign: "center",
    },
  });
