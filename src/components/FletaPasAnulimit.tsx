import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useVendosArsyen } from "../api/shtesatETermineve";
import { useStilet, useTema } from "../context/TemaContext";
import { useLevizja } from "../lib/levizjet";
import { prekja } from "../lib/prekja";
import { ARSYET_E_ANULIMIT, type ArsyejaEAnulimit } from "../lib/tipet";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import Butoni from "./Butoni";
import Ikona, { ikonat } from "./Ikona";
import { GabimiIFormes } from "./KornizaAuth";

type Props = {
  terminiId: string;
  onMbyll: () => void;
  onRezervo: () => void;
};

// Pas anulimit nga klienti: mesazhi, arsyeja (vetëm nëse dëshiron; ruhet sapo preket) dhe një termin tjetër.
export default function FletaPasAnulimit({ terminiId, onMbyll, onRezervo }: Props) {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const vendos = useVendosArsyen();
  const ngaPoshte = useLevizja("ngaPoshte");
  const [arsyeja, setArsyeja] = useState<ArsyejaEAnulimit | null>(null);

  function zgjidh(e_re: ArsyejaEAnulimit) {
    if (e_re === arsyeja) return;
    prekja.zgjedhje();
    setArsyeja(e_re);
    vendos.mutate({ terminiId, arsyeja: e_re }, { onError: () => setArsyeja(null) });
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onMbyll} statusBarTranslucent>
      <View style={styles.mbulesa}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onMbyll}
          accessibilityLabel={t("pergjithshme.mbyll")}
        />
        <Animated.View style={[styles.fleta, ngaPoshte]}>
          <ScrollView
            bounces={false}
            overScrollMode="never"
            contentContainerStyle={[styles.permbajtja, { paddingBottom: insets.bottom + hapesira.lg }]}
          >
            <Text style={styles.titulli}>{t("pasAnulimit.titulli")}</Text>
            <Text style={styles.teksti}>{t("pasAnulimit.teksti")}</Text>
            <GabimiIFormes mesazhi={vendos.isError ? t("pasAnulimit.gabimi") : null} />
            <View style={styles.arsyet}>
              {ARSYET_E_ANULIMIT.map((a) => {
                const aktive = a === arsyeja;
                return (
                  <Pressable
                    key={a}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: aktive }}
                    onPress={() => zgjidh(a)}
                    style={[styles.arsyeja, aktive && styles.arsyejaAktive]}
                  >
                    <Text style={styles.arsyejaTeksti}>{t(`pasAnulimit.${a}`)}</Text>
                    {aktive ? <Ikona emri={ikonat.konfirmo} madhesia={18} ngjyra={ngjyrat.ari} /> : null}
                  </Pressable>
                );
              })}
            </View>
            <Butoni titulli={t("pasAnulimit.rezervo")} ikona={ikonat.kalendar} onPress={onRezervo} />
            <Pressable
              accessibilityRole="button"
              onPress={onMbyll}
              style={({ pressed }) => [styles.mbyll, pressed && styles.shtypur]}
            >
              <Text style={styles.mbyllTeksti}>{t("pergjithshme.mbyll")}</Text>
            </Pressable>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    mbulesa: {
      flex: 1,
      backgroundColor: ngjyrat.mbulesa,
      justifyContent: "flex-end",
    },
    fleta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      borderCurve: "continuous",
      borderWidth: 1,
      borderBottomWidth: 0,
      borderColor: ngjyrat.kufiri,
      width: "100%",
      maxWidth: 560,
      maxHeight: "92%",
      alignSelf: "center",
      overflow: "hidden",
    },
    permbajtja: {
      padding: hapesira.xl,
      gap: hapesira.sm,
    },
    titulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 22,
    },
    teksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      lineHeight: 22,
    },
    arsyet: {
      gap: hapesira.sm,
      marginVertical: hapesira.md,
    },
    arsyeja: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: hapesira.md,
      minHeight: 50,
      paddingHorizontal: hapesira.lg,
      paddingVertical: 10,
      borderRadius: rrezja.md,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.siperfaqja2,
    },
    arsyejaAktive: {
      borderColor: ngjyrat.ari,
      backgroundColor: ngjyrat.ariIErret,
    },
    arsyejaTeksti: {
      flexShrink: 1,
      color: ngjyrat.teksti,
      fontSize: 16,
    },
    mbyll: {
      minHeight: 48,
      alignItems: "center",
      justifyContent: "center",
    },
    mbyllTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 16,
    },
    shtypur: {
      opacity: 0.6,
    },
  });
