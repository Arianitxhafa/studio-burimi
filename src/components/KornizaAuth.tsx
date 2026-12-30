import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStilet, useTema } from "../context/TemaContext";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import Ikona, { ikonat } from "./Ikona";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { kujtoOffline } from "../lib/lajmiOffline";
import { useEshteOnline } from "../lib/lidhja";
import { FOTO_E_LOKALIT } from "../lib/studio";
import { ButoniKthehu } from "./ButoniKthehu";
import { useKthimiNeAndroid } from "../lib/kthimiNeAndroid";
import Marka from "./Marka";
import { OraMbiFoto } from "./ZonaEOres";
import ZonaMeTastiere from "./ZonaMeTastiere";

type Props = {
  titulli: string;
  nentitulli: string;
  children: ReactNode;
  fundi?: ReactNode;
  // Shigjeta lart majtas; mungon vetëm te hyrja, ku s'ka faqe më para.
  onKthehu?: () => void;
};

// Sa vend (dp) i duhet formës mes kokës dhe tastierës, që një fushë të shihet e plotë.
const VENDI_I_FORMES = 150;
const TITULLI_NEN_SHIGJETE = 44;

// Në telefona Android të shkurtër koka dhe tastiera e mbushin ekranin dhe fusha s'shihet fare: vetëm
// atëherë koka tkurret derisa të mbyllet tastiera. Në telefonat e tjerë koka s'lëviz kurrë.
function useKokaETkurrur() {
  const lartesia = useRef(0);
  const [eTkurrur, setETkurrur] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const hapja = Keyboard.addListener("keyboardDidShow", (e) => {
      if (e.endCoordinates.screenY - lartesia.current < VENDI_I_FORMES) setETkurrur(true);
    });
    const mbyllja = Keyboard.addListener("keyboardDidHide", () => setETkurrur(false));
    return () => {
      hapja.remove();
      mbyllja.remove();
    };
  }, []);
  return { eTkurrur, ruajLartesine: (l: number) => { if (!eTkurrur) lartesia.current = l; } };
}

// Pamja e përbashkët e ekraneve të hyrjes dhe regjistrimit.
export default function KornizaAuth({
  titulli,
  nentitulli,
  children,
  fundi,
  onKthehu,
}: Props) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  useKthimiNeAndroid(onKthehu);
  const { eTkurrur, ruajLartesine } = useKokaETkurrur();

  return (
    // Logoja, titulli dhe teksti janë fiks sipër, jashtë lëvizjes: kur hapet tastiera (edhe te forma e
    // gjatë e regjistrimit) lëviz vetëm forma poshtë tyre.
    <View style={styles.container}>
      <OraMbiFoto />
      {/* Një punim i Studios sipër, që zbehet te sfondi. */}
      <View style={[styles.foto, eTkurrur && styles.fotoETkurrur]} pointerEvents="none">
        <Image
          source={FOTO_E_LOKALIT}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <LinearGradient
          colors={["rgba(0,0,0,0.3)", "rgba(0,0,0,0.05)", ngjyrat.sfondi]}
          locations={[0, 0.3, 0.72]}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <View
        style={[styles.koka, { paddingTop: insets.top + (eTkurrur ? TITULLI_NEN_SHIGJETE : hapesira.xxl) }]}
        onLayout={(e) => ruajLartesine(e.nativeEvent.layout.height)}
      >
        {eTkurrur ? null : (
          <View style={styles.marka}>
            <Marka />
          </View>
        )}
        <Text style={[styles.titulli, eTkurrur && styles.titulliITkurrur]} numberOfLines={eTkurrur ? 1 : undefined}>
          {titulli}
        </Text>
        {eTkurrur ? null : <Text style={styles.nentitulli}>{nentitulli}</Text>}
      </View>

      <ZonaMeTastiere vetemAndroid>
      <ScrollView
        style={styles.levizja}
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[
          styles.permbajtja,
          { paddingBottom: insets.bottom + hapesira.xl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.forma}>{children}</View>

        {fundi ? <View style={styles.fundi}>{fundi}</View> : null}
      </ScrollView>
      </ZonaMeTastiere>

      {onKthehu ? (
        <View style={[styles.kthehu, { top: insets.top + 2 }]}>
          <ButoniKthehu mbiFoto onPress={onKthehu} />
        </View>
      ) : null}
    </View>
  );
}

// Kur shkaku është interneti, arsyen e thotë vetëm karta në mes të ekranit (NjoftimiOffline), që të
// mos dalin dy mesazhe njëherësh. Fshehja mban mend gabimin edhe pasi kthehet lidhja.
export function GabimiIFormes({ mesazhi }: { mesazhi: string | null }) {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const online = useEshteOnline();
  const [ngaInterneti, setNgaInterneti] = useState<string | null>(null);
  const paInternet =
    mesazhi === t("offline.duhetInterneti") ||
    (!online && mesazhi === t("pergjithshme.gabimPapritur"));
  if (paInternet && ngaInterneti !== mesazhi) setNgaInterneti(mesazhi);
  if (!mesazhi && ngaInterneti) setNgaInterneti(null);

  useEffect(() => {
    if (paInternet) kujtoOffline();
  }, [paInternet]);

  if (!mesazhi || paInternet || ngaInterneti === mesazhi) return null;

  return (
    <View accessibilityRole="alert" style={styles.gabimi}>
      <Ikona emri={ikonat.gabim} madhesia={16} ngjyra={ngjyrat.rrezik} />
      <Text style={styles.gabimiTeksti}>{mesazhi}</Text>
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: ngjyrat.sfondi,
    },
    koka: {
      paddingHorizontal: hapesira.xl,
      width: "100%",
      maxWidth: 480,
      alignSelf: "center",
    },
    kthehu: {
      position: "absolute",
      left: hapesira.md,
    },
    levizja: {
      flex: 1,
    },
    permbajtja: {
      flexGrow: 1,
      paddingHorizontal: hapesira.xl,
      width: "100%",
      maxWidth: 480,
      alignSelf: "center",
    },
    foto: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 340,
    },
    fotoETkurrur: {
      height: 150,
    },
    marka: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
      // Pak më lart se më parë, që forma e regjistrimit të ketë vend mbi tastierë.
      marginTop: 90,
      marginBottom: hapesira.xl,
    },
    logo: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: ngjyrat.ari,
      alignItems: "center",
      justifyContent: "center",
    },
    emriMarkes: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 20,
      letterSpacing: -0.3,
    },
    titulli: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 32,
      letterSpacing: -0.6,
    },
    titulliITkurrur: {
      fontSize: 22,
      marginBottom: hapesira.md,
    },
    nentitulli: {
      color: ngjyrat.tekstiDyte,
      fontSize: 16,
      marginTop: 6,
      marginBottom: hapesira.xxl,
    },
    forma: {
      gap: hapesira.xs,
    },
    fundi: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 6,
      marginTop: "auto",
      paddingTop: hapesira.xxl,
    },
    gabimi: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
      backgroundColor: ngjyrat.rrezikSfond,
      borderRadius: rrezja.md,
      borderWidth: 1,
      borderColor: ngjyrat.rrezikKufiri,
      padding: hapesira.md,
      marginBottom: hapesira.lg,
    },
    gabimiTeksti: {
      flex: 1,
      color: ngjyrat.rrezik,
      fontSize: 14,
      fontWeight: "600",
    },
  });
