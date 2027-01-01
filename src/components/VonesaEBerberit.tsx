import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNjoftoVonesen } from "../api/shtesatETermineve";
import { mesazhiIGabimitTeRezervimit } from "../api/terminet";
import { useStilet, useTema } from "../context/TemaContext";
import { prekja } from "../lib/prekja";
import { MINUTAT_E_VONESES, oraPasMinutave } from "../lib/vonesa";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import Ikona, { ikonat } from "./Ikona";
import { GabimiIFormes } from "./KornizaAuth";

type Props = {
  terminiId: string;
  oraLokale: string;
  // Minutat e njoftuara tani; null pa vonesë.
  vonesa: number | null;
};

// "Po vonohem": një prekje dhe klienti merr njoftimin me orën e pritshme. Ora e terminit nuk ndryshon.
export default function VonesaEBerberit({ terminiId, oraLokale, vonesa }: Props) {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const njofto = useNjoftoVonesen();
  // Gjatë dërgimit theksohet menjëherë ajo që u prek.
  const zgjedhur = njofto.isPending ? njofto.variables.minutat : (vonesa ?? 0);

  function dergo(minutat: number) {
    if (njofto.isPending || minutat === (vonesa ?? 0)) return;
    prekja.zgjedhje();
    njofto.mutate({ terminiId, minutat }, { onSuccess: () => prekja.sukses(), onError: () => prekja.gabim() });
  }

  return (
    <View style={styles.karta}>
      <View style={styles.koka}>
        <Ikona emri={ikonat.ora} madhesia={16} ngjyra={ngjyrat.ari} />
        <Text style={styles.titulli}>{t("vonesa.titulli")}</Text>
      </View>
      <Text style={styles.teksti}>
        {vonesa
          ? t("vonesa.pritet", { min: vonesa, ora: oraPasMinutave(oraLokale, vonesa) })
          : t("vonesa.teksti")}
      </Text>
      <View style={styles.minutat}>
        {MINUTAT_E_VONESES.map((m) => {
          const aktive = zgjedhur === m;
          return (
            <Pressable
              key={m}
              accessibilityRole="button"
              accessibilityState={{ selected: aktive, busy: aktive && njofto.isPending }}
              disabled={njofto.isPending}
              onPress={() => dergo(m)}
              style={({ pressed }) => [styles.minuta, aktive && styles.minutaAktive, pressed && styles.shtypur]}
            >
              <Text style={[styles.minutaTeksti, aktive && styles.minutaTekstiAktiv]} numberOfLines={1}>
                {t("vonesa.min", { min: m })}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <GabimiIFormes mesazhi={njofto.isError ? mesazhiIGabimitTeRezervimit(njofto.error, t) : null} />
      {njofto.isSuccess && njofto.data !== "njejte" ? (
        <Text style={styles.teksti} accessibilityLiveRegion="polite">
          {t(njofto.data === "derguar" ? "vonesa.uNjoftua" : "vonesa.paNjoftime")}
        </Text>
      ) : null}
      {vonesa ? (
        <Pressable
          accessibilityRole="button"
          disabled={njofto.isPending}
          hitSlop={8}
          onPress={() => dergo(0)}
          style={styles.hiqe}
        >
          <Text style={styles.hiqeTeksti}>{t("vonesa.hiqe")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    karta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.md,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      padding: hapesira.lg,
      marginBottom: hapesira.xl,
      gap: hapesira.md,
    },
    koka: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
    },
    titulli: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 16,
    },
    teksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      lineHeight: 20,
    },
    minutat: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: hapesira.sm,
    },
    minuta: {
      flexGrow: 1,
      minHeight: 48,
      paddingHorizontal: 4,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: rrezja.sm,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.siperfaqja2,
    },
    minutaAktive: {
      borderColor: ngjyrat.ari,
      backgroundColor: ngjyrat.ari,
    },
    minutaTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 15,
    },
    minutaTekstiAktiv: {
      color: ngjyrat.mbiAri,
    },
    shtypur: {
      opacity: 0.8,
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
  });
