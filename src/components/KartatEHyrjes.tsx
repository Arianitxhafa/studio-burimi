import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View, type TextProps } from "react-native";
import { ngjyratCelta, ngjyratErrta, hapesira, rrezja, shkronjat } from "../theme";
import Ikona, { ikonat, type EmriIkones } from "./Ikona";

// Kartat e hyrjes janë ilustrime të aplikacionit, jo butona: nuk preken, lexuesi i ekranit i kalon,
// dhe shkrimi i tyre rritet pak, që të mos dalin jashtë ekranit.
function Ilustrimi({ children }: { children: ReactNode }) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={styles.ilustrimi}
    >
      {children}
    </View>
  );
}

function T(props: TextProps) {
  return <Text maxFontSizeMultiplier={1.1} {...props} />;
}

function Rrethi({ ikona }: { ikona: EmriIkones }) {
  return (
    <View style={styles.rrethi}>
      <Ikona emri={ikona} madhesia={20} ngjyra={ngjyratErrta.theksi} />
    </View>
  );
}

const QETHJET = ["Low taper", "Slick back", "Mid fade"];

export function KartaEAsistentit() {
  const { t } = useTranslation();
  return (
    <Ilustrimi>
      <View style={styles.karta}>
        <View style={styles.rreshti}>
          <Rrethi ikona={ikonat.asistenti} />
          <View style={styles.zgjerohet}>
            <T style={styles.titulli}>{t("onboarding.asistenti")}</T>
            <T style={styles.teksti}>{t("onboarding.asistentiTeksti")}</T>
          </View>
        </View>
        <View style={[styles.rreshti, styles.ngushte]}>
          {QETHJET.map((q, i) => (
            <View key={q} style={[styles.qelia, styles.stili, i === 1 && styles.zgjedhur]}>
              <T style={styles.stiliTeksti} numberOfLines={1} adjustsFontSizeToFit>
                {q}
              </T>
            </View>
          ))}
        </View>
      </View>
    </Ilustrimi>
  );
}

const DITET = [
  { emri: "koha.d1", numri: 4 },
  { emri: "koha.d2", numri: 5 },
  { emri: "koha.d3", numri: 6 },
  { emri: "koha.d4", numri: 7 },
] as const;

const ORET = [
  ["15:30", "16:00", "16:30"],
  ["17:00", "17:30", "18:00"],
];

// `eShkurter`: në telefona të ulët hiqet pjesa që nuk duhet për ta kuptuar figurën.
export function KartaERezervimit({ eShkurter }: { eShkurter: boolean }) {
  const { t } = useTranslation();
  return (
    <Ilustrimi>
      <View style={[styles.karta, styles.hapesirat]}>
        <View style={styles.rreshti}>
          <View style={styles.zgjerohet}>
            <T style={styles.titulliMadh}>{t("onboarding.qethja")}</T>
            <T style={styles.teksti}>{t("onboarding.qethjaDetaje")}</T>
          </View>
          <T style={styles.titulliMadh}>5 €</T>
        </View>
        <View style={[styles.rreshti, styles.ngushte]}>
          {DITET.map((d, i) => (
            <View key={d.emri} style={[styles.qelia, styles.dita, i === 1 && styles.ditaZgjedhur]}>
              <T style={[styles.ditaEmri, i === 1 && styles.tekstIZi]}>{t(d.emri)}</T>
              <T style={[styles.titulliMadh, i === 1 && styles.tekstIZi]}>{d.numri}</T>
            </View>
          ))}
        </View>
        {(eShkurter ? ORET.slice(1) : ORET).map((rreshti) => (
          <View key={rreshti[0]} style={[styles.rreshti, styles.ngushte]}>
            {rreshti.map((ora) => (
              <View key={ora} style={[styles.qelia, styles.ora, ora === "17:00" && styles.zgjedhur]}>
                <T style={styles.titulli}>{ora}</T>
              </View>
            ))}
          </View>
        ))}
        {eShkurter ? null : (
          <View style={[styles.rreshti, styles.ngushte]}>
            <Ikona emri={ikonat.konfirmo} madhesia={18} ngjyra={ngjyratErrta.jeshile} />
            <T style={styles.zgjedhja}>{t("onboarding.zgjedhja")}</T>
          </View>
        )}
      </View>
    </Ilustrimi>
  );
}

// `njoftimet`: sa njoftime zë ekrani nën termin (0–2).
export function KartaETerminitTend({ njoftimet }: { njoftimet: number }) {
  const { t } = useTranslation();
  return (
    <Ilustrimi>
      <View style={styles.karta}>
        <View style={styles.rreshti}>
          <T style={[styles.teksti, styles.zgjerohet]}>{t("onboarding.iRadhes")}</T>
          <View style={styles.statusi}>
            <T style={styles.statusiTeksti}>{t("onboarding.konfirmuar")}</T>
          </View>
        </View>
        <T style={styles.koha}>{t("onboarding.koha")}</T>
        <T style={styles.teksti}>{t("onboarding.terminiDetaje")}</T>
        <View style={[styles.rreshti, styles.ngushte, styles.butonat]}>
          <View style={[styles.qelia, styles.butoni, styles.zgjedhur]}>
            <T style={styles.titulli} numberOfLines={1} adjustsFontSizeToFit>
              {t("onboarding.ndrysho")}
            </T>
          </View>
          <View style={[styles.qelia, styles.butoni]}>
            <T style={styles.titulli} numberOfLines={1} adjustsFontSizeToFit>
              {t("onboarding.anulo")}
            </T>
          </View>
        </View>
      </View>
      {njoftimet > 1 ? (
        <Njoftimi
          ikona={ikonat.zile}
          titulli={t("onboarding.njoftimi1")}
          teksti={t("onboarding.njoftimi1Teksti")}
          koha={t("onboarding.tani")}
        />
      ) : null}
      {njoftimet > 0 ? (
        <Njoftimi
          ikona={ikonat.ora}
          titulli={t("onboarding.njoftimi2")}
          teksti={t("onboarding.njoftimi2Teksti")}
          koha="15:00"
        />
      ) : null}
    </Ilustrimi>
  );
}

type NjoftimiProps = { ikona: EmriIkones; titulli: string; teksti: string; koha: string };

function Njoftimi({ ikona, titulli, teksti, koha }: NjoftimiProps) {
  return (
    <View style={[styles.karta, styles.rreshti]}>
      <Rrethi ikona={ikona} />
      <View style={styles.zgjerohet}>
        <View style={[styles.rreshti, styles.ngushte]}>
          <T style={[styles.titulli, styles.zgjerohet]}>{titulli}</T>
          <T style={styles.ora2}>{koha}</T>
        </View>
        <T style={styles.teksti}>{teksti}</T>
      </View>
    </View>
  );
}

// Hyrja është e errët në të dy temat, ndaj ngjyrat merren drejt nga tema e errët. E kuqja është ajo
// më e thella e temës së çelët.
const styles = StyleSheet.create({
  ilustrimi: {
    gap: hapesira.md,
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
  },
  karta: {
    backgroundColor: ngjyratErrta.siperfaqja,
    borderWidth: 1,
    borderColor: ngjyratErrta.kufiri,
    borderRadius: rrezja.lg,
    borderCurve: "continuous",
    padding: 14,
  },
  hapesirat: {
    gap: 10,
  },
  rreshti: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  ngushte: {
    gap: 8,
  },
  zgjerohet: {
    flex: 1,
  },
  rrethi: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: ngjyratErrta.ariIErret,
  },
  titulli: {
    ...shkronjat.etiketeBold,
    color: ngjyratErrta.teksti,
    fontSize: 15,
  },
  titulliMadh: {
    ...shkronjat.etiketeBold,
    color: ngjyratErrta.teksti,
    fontSize: 18,
  },
  teksti: {
    color: ngjyratErrta.tekstiDyte,
    fontSize: 14,
    lineHeight: 20,
  },
  qelia: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: rrezja.sm,
    borderCurve: "continuous",
    backgroundColor: ngjyratErrta.siperfaqja2,
  },
  zgjedhur: {
    backgroundColor: ngjyratCelta.ari,
  },
  stili: {
    minHeight: 36,
    marginTop: 12,
    paddingHorizontal: 6,
  },
  stiliTeksti: {
    ...shkronjat.etiketeBold,
    color: ngjyratErrta.teksti,
    fontSize: 14,
  },
  dita: {
    paddingVertical: 7,
  },
  ditaEmri: {
    color: ngjyratErrta.tekstiDyte,
    fontSize: 13,
  },
  ditaZgjedhur: {
    backgroundColor: ngjyratErrta.teksti,
  },
  tekstIZi: {
    color: ngjyratErrta.sfondi,
  },
  ora: {
    minHeight: 46,
  },
  zgjedhja: {
    ...shkronjat.etiketeBold,
    flex: 1,
    color: ngjyratErrta.jeshile,
    fontSize: 15,
  },
  statusi: {
    borderRadius: rrezja.plote,
    backgroundColor: "#16341F",
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusiTeksti: {
    ...shkronjat.etiketeBold,
    color: ngjyratErrta.jeshile,
    fontSize: 13,
  },
  koha: {
    ...shkronjat.titullBold,
    color: ngjyratErrta.teksti,
    fontSize: 24,
    marginTop: 6,
  },
  butonat: {
    marginTop: 12,
  },
  butoni: {
    minHeight: 44,
    paddingHorizontal: 8,
  },
  ora2: {
    color: ngjyratErrta.tekstiZbehte,
    fontSize: 13,
  },
});
