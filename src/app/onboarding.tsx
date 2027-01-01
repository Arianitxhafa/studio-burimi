import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, { useAnimatedReaction, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import Butoni from "../components/Butoni";
import Ikona, { ikonat } from "../components/Ikona";
import { KartaEAsistentit, KartaERezervimit, KartaETerminitTend } from "../components/KartatEHyrjes";
import { OraMbiFoto } from "../components/ZonaEOres";
import { usePreferencat } from "../context/PreferencatContext";
import { useKthimiNeAndroid } from "../lib/kthimiNeAndroid";
import { FOTO_E_LOKALIT, FOTOT_E_STUDIOS } from "../lib/studio";
import { hapesira, ngjyratCelta, shkronjat } from "../theme";

const SFONDI = "#0E0E0E";

const faqet = [
  { lloji: "stili", foto: FOTOT_E_STUDIOS[4], titulli: "onboarding.titulli1", teksti: "onboarding.teksti1" },
  { lloji: "rezervimi", foto: FOTO_E_LOKALIT, titulli: "onboarding.titulli2", teksti: "onboarding.teksti2" },
  { lloji: "termini", foto: FOTO_E_LOKALIT, titulli: "onboarding.titulli3", teksti: "onboarding.teksti3" },
] as const;

// Hyrja e parë në aplikacion: stili me AI, rezervimi dhe termini. Çdo faqe tregon pjesën e
// aplikacionit për të cilën flet teksti i saj.
export default function Onboarding() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width: gjeresia } = useWindowDimensions();
  const { perfundoOnboarding } = usePreferencat();
  const scrollRef = useRef<Animated.ScrollView>(null);
  const pozicioni = useSharedValue(0);
  const [faqja, setFaqja] = useState(0);

  const neScroll = useAnimatedScrollHandler((e) => {
    pozicioni.set(e.contentOffset.x);
  });

  // Faqja aktive llogaritet nga pozicioni (onMomentumScrollEnd nuk thirret në web).
  useAnimatedReaction(
    () => Math.round(pozicioni.get() / gjeresia),
    (tani, mePare) => {
      if (tani !== mePare) scheduleOnRN(setFaqja, tani);
    },
  );

  function shkoTe(tjetra: number) {
    setFaqja(tjetra);
    scrollRef.current?.scrollTo({ x: gjeresia * tjetra, animated: true });
  }

  const kthehu = () => shkoTe(faqja - 1);
  useKthimiNeAndroid(faqja > 0 ? kthehu : undefined);

  const eFundit = faqja === faqet.length - 1;

  return (
    <View style={styles.container}>
      <OraMbiFoto />
      <Animated.ScrollView
        bounces={false}
        overScrollMode="never"
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={neScroll}
        scrollEventThrottle={16}
        style={styles.faqet}
      >
        {faqet.map((f) => (
          <Faqja key={f.lloji} faqja={f} gjeresia={gjeresia} />
        ))}
      </Animated.ScrollView>

      <View style={[styles.koka, { top: insets.top + hapesira.sm }]} pointerEvents="box-none">
        {faqja > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("harta.kthehu")}
            onPress={kthehu}
            hitSlop={8}
            style={({ pressed }) => [styles.kthehu, pressed && styles.shtypur]}
          >
            <Ikona emri={ikonat.majtas} madhesia={22} ngjyra="#FFFFFF" />
          </Pressable>
        ) : (
          <View />
        )}
        {eFundit ? null : (
          <Pressable
            accessibilityRole="button"
            onPress={perfundoOnboarding}
            hitSlop={8}
            style={({ pressed }) => [styles.kaloButoni, pressed && styles.shtypur]}
          >
            <Text style={styles.kalo}>{t("onboarding.kalo")}</Text>
          </Pressable>
        )}
      </View>

      <View style={[styles.fundi, { paddingBottom: insets.bottom + hapesira.lg }]}>
        <View style={styles.pikat}>
          {faqet.map((f, i) => (
            <View key={f.lloji} style={[styles.pika, i === faqja && styles.pikaAktive]} />
          ))}
        </View>
        <Butoni
          titulli={t(eFundit ? "onboarding.fillo" : "onboarding.tjetra")}
          onPress={eFundit ? perfundoOnboarding : () => shkoTe(faqja + 1)}
          style={styles.butoni}
        />
      </View>
    </View>
  );
}

function Faqja({ faqja, gjeresia }: { faqja: (typeof faqet)[number]; gjeresia: number }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { height, fontScale } = useWindowDimensions();
  const lartesia = (height - insets.top - insets.bottom) / Math.max(1, fontScale);
  const eStilit = faqja.lloji === "stili";

  return (
    <View style={[styles.faqja, { width: gjeresia }]}>
      <View style={[styles.figura, { paddingTop: insets.top + 64 }, eStilit && styles.figuraEStilit]}>
        <View style={StyleSheet.absoluteFill}>
          <Image
            source={faqja.foto}
            style={[StyleSheet.absoluteFill, !eStilit && styles.fotoEZbehur]}
            contentFit="cover"
            contentPosition={eStilit ? { top: 0, right: 0 } : "center"}
          />
          <LinearGradient
            colors={["rgba(14,14,14,0.6)", "rgba(14,14,14,0)", "rgba(14,14,14,0.1)", SFONDI]}
            locations={[0, 0.24, 0.6, 1]}
            style={StyleSheet.absoluteFill}
          />
        </View>
        {eStilit ? <KartaEAsistentit /> : null}
        {faqja.lloji === "rezervimi" ? <KartaERezervimit eShkurter={lartesia < 720} /> : null}
        {faqja.lloji === "termini" ? <KartaETerminitTend njoftimet={lartesia < 600 ? 0 : lartesia < 720 ? 1 : 2} /> : null}
      </View>
      <View style={styles.shkrimi}>
        <Text style={styles.titulli} maxFontSizeMultiplier={1.3}>
          {t(faqja.titulli)}
        </Text>
        <Text style={styles.teksti} maxFontSizeMultiplier={1.4}>
          {t(faqja.teksti)}
        </Text>
      </View>
    </View>
  );
}

// Hyrja është gjithmonë e errët, si fotot, edhe në temën e çelët.
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SFONDI,
  },
  koka: {
    position: "absolute",
    left: hapesira.lg,
    right: hapesira.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
  },
  kthehu: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(14,14,14,0.72)",
  },
  kaloButoni: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: "rgba(14,14,14,0.72)",
  },
  kalo: {
    ...shkronjat.etiketeBold,
    color: "#FFFFFF",
    fontSize: 15,
  },
  shtypur: {
    opacity: 0.7,
  },
  faqet: {
    flex: 1,
  },
  faqja: {
    flex: 1,
  },
  figura: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: hapesira.xl,
    overflow: "hidden",
  },
  figuraEStilit: {
    justifyContent: "flex-end",
    paddingBottom: hapesira.xl,
  },
  fotoEZbehur: {
    opacity: 0.36,
  },
  shkrimi: {
    paddingHorizontal: hapesira.xl,
    paddingTop: hapesira.lg,
    paddingBottom: hapesira.xl,
  },
  titulli: {
    ...shkronjat.titullBold,
    color: "#FFFFFF",
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.4,
  },
  teksti: {
    color: "#CFCCC6",
    fontSize: 17,
    lineHeight: 25,
    marginTop: hapesira.sm,
    maxWidth: 420,
  },
  fundi: {
    paddingHorizontal: hapesira.xl,
    gap: hapesira.xl,
  },
  pikat: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  pika: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.35)",
  },
  pikaAktive: {
    width: 26,
    backgroundColor: "#FFFFFF",
  },
  butoni: {
    backgroundColor: ngjyratCelta.ari,
    borderColor: ngjyratCelta.ari,
  },
});
