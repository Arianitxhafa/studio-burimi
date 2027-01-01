import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStilet, useTema } from "../context/TemaContext";
import type { StiliNgaAsistenti } from "../lib/stiliNgaAsistenti";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import Butoni from "./Butoni";
import { ButoniKthehu } from "./ButoniKthehu";
import Celesi from "./Celesi";
import Ikona, { ikonat } from "./Ikona";
import { GabimiIFormes } from "./KornizaAuth";

type Props = {
  koha: string;
  detajet: string;
  // null pasi klienti e heq.
  stili: StiliNgaAsistenti | null;
  dergoFoton: boolean;
  onDergoFoton: (po: boolean) => void;
  onHiqStilin: () => void;
  gabimi: string | null;
  ngarkohet: boolean;
  onDergo: () => void;
  onMbyll: () => void;
};

// Hapi i fundit kur rezervimi nisi nga Asistenti: çka i shkon berberit bashkë me terminin. Fotoja
// është e fikur derisa ta ndezë vetë klienti.
export default function KonfirmimiMeStil({
  koha,
  detajet,
  stili,
  dergoFoton,
  onDergoFoton,
  onHiqStilin,
  gabimi,
  ngarkohet,
  onDergo,
  onMbyll,
}: Props) {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const mbyll = () => {
    if (!ngarkohet) onMbyll();
  };

  return (
    <Modal visible animationType="fade" onRequestClose={mbyll} statusBarTranslucent>
      <View style={[styles.ekrani, { paddingTop: insets.top }]}>
        <View style={styles.koka}>
          <ButoniKthehu onPress={mbyll} />
          <Text style={styles.titulli} numberOfLines={1}>
            {t("konfirmimiMeStil.titulli")}
          </Text>
        </View>
        <ScrollView bounces={false} overScrollMode="never" contentContainerStyle={styles.permbajtja}>
          <View style={styles.karta}>
            <Text style={styles.koha}>{koha}</Text>
            <Text style={styles.teksti}>{detajet}</Text>
          </View>

          {stili ? (
            <View style={styles.karta}>
              <View style={styles.rreshti}>
                <View style={styles.ikona}>
                  <Ikona emri={ikonat.asistenti} madhesia={20} ngjyra={ngjyrat.ari} />
                </View>
                <View style={styles.rreshtiTeksti}>
                  <Text style={styles.teksti}>{t("stili.ngaAsistenti")}</Text>
                  <Text style={styles.emri}>{stili.emri}</Text>
                </View>
              </View>
              <View style={styles.vija} />
              <Text style={styles.teksti}>{t("konfirmimiMeStil.berberiESheh")}</Text>
              <Pressable
                accessibilityRole="button"
                disabled={ngarkohet}
                hitSlop={8}
                onPress={onHiqStilin}
                style={styles.hiqe}
              >
                <Text style={styles.hiqeTeksti}>{t("konfirmimiMeStil.hiqe")}</Text>
              </Pressable>
            </View>
          ) : null}

          {stili?.fotoUri ? (
            <View style={[styles.karta, styles.rreshti]}>
              <Ikona emri={ikonat.kamera} madhesia={20} ngjyra={ngjyrat.tekstiDyte} />
              <View style={styles.rreshtiTeksti}>
                <Text style={styles.emri}>{t("konfirmimiMeStil.foto")}</Text>
                <Text style={styles.teksti}>{t("konfirmimiMeStil.fotoTeksti")}</Text>
              </View>
              <Celesi
                value={dergoFoton}
                onValueChange={onDergoFoton}
                disabled={ngarkohet}
                accessibilityLabel={t("konfirmimiMeStil.foto")}
              />
            </View>
          ) : null}
        </ScrollView>
        <View style={[styles.fundi, { paddingBottom: insets.bottom + hapesira.lg }]}>
          <GabimiIFormes mesazhi={gabimi} />
          <Butoni titulli={t("konfirmimiMeStil.dergo")} ngarkohet={ngarkohet} onPress={onDergo} />
        </View>
      </View>
    </Modal>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    ekrani: {
      flex: 1,
      backgroundColor: ngjyrat.sfondi,
    },
    koka: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      minHeight: 56,
      paddingRight: hapesira.xl,
    },
    titulli: {
      ...shkronjat.titullBold,
      flexShrink: 1,
      color: ngjyrat.teksti,
      fontSize: 19,
    },
    permbajtja: {
      padding: hapesira.xl,
      paddingTop: hapesira.sm,
      gap: hapesira.lg,
    },
    karta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      padding: hapesira.lg,
      gap: hapesira.sm,
    },
    rreshti: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    rreshtiTeksti: {
      flex: 1,
      gap: 2,
    },
    ikona: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
    },
    koha: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 20,
    },
    emri: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 16,
    },
    teksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      lineHeight: 21,
    },
    vija: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: ngjyrat.kufiri,
      marginVertical: 4,
    },
    hiqe: {
      alignSelf: "flex-start",
      minHeight: 32,
      justifyContent: "center",
    },
    hiqeTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.ari,
      fontSize: 15,
    },
    fundi: {
      paddingHorizontal: hapesira.xl,
      paddingTop: hapesira.md,
      gap: hapesira.sm,
    },
  });
