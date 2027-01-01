import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { hiqNgaRadha, useRezervimetNePritje } from "../api/rezervimetNePritje";
import { useSherbimet } from "../api/sherbimet";
import { mesazhiIGabimitTeRezervimit } from "../api/terminet";
import { useAuth } from "../context/AuthContext";
import { useStilet, useTema } from "../context/TemaContext";
import { useEmratNeGjuhe } from "../hooks/useEmratNeGjuhe";
import { formatoDaten } from "../lib/datat";
import { formatoCmimin } from "../lib/formatimi";
import { mbajStilin } from "../lib/stiliNgaAsistenti";
import { KALOI, type RezervimiNePritje } from "../lib/radhaERezervimeve";
import { STUDIO_ID } from "../lib/studio";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../theme";
import Butoni from "./Butoni";
import Ikona, { ikonat } from "./Ikona";

// Rezervimet e bëra pa internet, që berberi ende nuk i ka marrë, dhe ato që serveri nuk i pranoi.
export default function RezervimetNePritje({ style }: { style?: StyleProp<ViewStyle> }) {
  const styles = useStilet(krijoStilet);
  const { sesioni } = useAuth();
  const radha = useRezervimetNePritje(sesioni?.user.id);
  if (radha.length === 0) return null;
  return (
    <View style={[styles.lista, style]}>
      {radha.map((r) => (
        <Karta key={r.id} r={r} />
      ))}
    </View>
  );
}

function Karta({ r }: { r: RezervimiNePritje }) {
  const { t } = useTranslation();
  const { emriNeGjuhe } = useEmratNeGjuhe();
  const { ngjyrat, statusetMeta } = useTema();
  const styles = useStilet(krijoStilet);
  const sherbimet = useSherbimet(STUDIO_ID).data ?? [];
  const emrat = r.sherbimet
    .map((id) => sherbimet.find((s) => s.id === id))
    .filter((s) => s !== undefined)
    .map((s) => emriNeGjuhe(s.emri, s.emri_en))
    .join(" + ");
  const refuzuar = r.refuzimi !== null;
  const meta = refuzuar ? statusetMeta.anuluar : statusetMeta.ne_pritje;

  return (
    <View style={[styles.karta, { borderColor: meta.ngjyra }]}>
      <View style={[styles.statusi, { backgroundColor: meta.sfondi }]}>
        <Ikona emri={refuzuar ? ikonat.gabim : ikonat.kohezgjatja} madhesia={14} ngjyra={meta.ngjyra} />
        <Text style={[styles.statusiTeksti, { color: meta.ngjyra }]}>
          {t(refuzuar ? "radha.nukUDergua" : "radha.pretInternetin")}
        </Text>
      </View>
      <Text style={styles.koha}>
        {formatoDaten(r.data, t)} · {r.ora}
      </Text>
      <Text style={styles.detajet}>
        {[emrat, t("terminetEMia.me", { berberi: r.berberiEmri.split(" ")[0] }), formatoCmimin(r.cmimiCenta)]
          .filter(Boolean)
          .join(" · ")}
      </Text>
      <Text style={styles.teksti}>
        {!refuzuar
          ? t("radha.pretTeksti")
          : r.refuzimi === KALOI
            ? t("radha.kaloi")
            : mesazhiIGabimitTeRezervimit({ code: r.refuzimi }, t)}
      </Text>
      <View style={styles.butonat}>
        {refuzuar ? (
          <Butoni
            titulli={t("radha.zgjidhTjeter")}
            ikona={ikonat.kalendar}
            onPress={() =>
              router.push({
                pathname: "/rezervo/orari",
                params: {
                  berberiId: r.berberiId,
                  emri: r.berberiEmri,
                  sherbimet: r.sherbimet.join(","),
                  data: r.data,
                  ...(r.stili ? { stili: mbajStilin(r.stili) } : {}),
                },
              })
            }
          />
        ) : null}
        <Butoni
          titulli={t(refuzuar ? "radha.hiqe" : "radha.anulo")}
          varianti="dytesor"
          ikona={refuzuar ? undefined : ikonat.mbyll}
          onPress={() => void hiqNgaRadha(r.id)}
        />
      </View>
      {refuzuar ? null : (
        <Text style={[styles.shenimi, { color: ngjyrat.tekstiDyte }]}>{t("radha.hapeAplikacionin")}</Text>
      )}
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    lista: {
      gap: hapesira.md,
    },
    karta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderCurve: "continuous",
      borderWidth: 1,
      padding: hapesira.lg,
      gap: hapesira.sm,
    },
    statusi: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: rrezja.plote,
    },
    statusiTeksti: {
      ...shkronjat.etiketeBold,
      fontSize: 13,
    },
    koha: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 20,
    },
    detajet: {
      color: ngjyrat.teksti,
      fontSize: 15,
    },
    teksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      lineHeight: 21,
    },
    butonat: {
      gap: hapesira.sm,
      marginTop: hapesira.sm,
    },
    shenimi: {
      fontSize: 13,
      lineHeight: 18,
    },
  });
