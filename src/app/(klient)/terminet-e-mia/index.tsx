import { Image } from "expo-image";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTani } from "../../../hooks/useTani";
import { useHapjaEPare } from "../../../hooks/useHapjaEPare";
import { useHapesiraETabeve } from "../../../hooks/useHapesiraETabeve";
import {
  useLargohuNgaLista,
  useListaImeEPritjes,
} from "../../../api/listaEPritjes";
import {
  mesazhiIGabimitTeRezervimit,
  useAnuloTerminin,
  useTerminetEMia,
} from "../../../api/terminet";
import BadgeStatusi from "../../../components/BadgeStatusi";
import Butoni from "../../../components/Butoni";
import DialogKonfirmimi from "../../../components/DialogKonfirmimi";
import Ikona, { ikonat, type EmriIkones } from "../../../components/Ikona";
import { GabimiIFormes } from "../../../components/KornizaAuth";
import KartaSiIshte from "../../../components/KartaSiIshte";
import LogoStudio from "../../../components/LogoStudio";
import RezervimetNePritje from "../../../components/RezervimetNePritje";
import TerminiIRadhes from "../../../components/TerminiIRadhes";
import Yjet from "../../../components/Yjet";
import FletaPasAnulimit from "../../../components/FletaPasAnulimit";
import Ngarkimi from "../../../components/Ngarkimi";
import SkeletiITermineve from "../../../components/SkeletiITermineve";
import { useEshteOnline } from "../../../lib/lidhja";
import Animated from "react-native-reanimated";
import { useStilet, useTema } from "../../../context/TemaContext";
import { formatoDaten, formatoDatenNeFjali } from "../../../lib/datat";
import { formatoCmimin } from "../../../lib/formatimi";
import { shtoNeKalendar } from "../../../lib/kalendari";
import type { TerminiIKlientit } from "../../../lib/tipet";
import { useHapUdhezimet } from "../../../api/udhezimet";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../../../theme";
import { useEmratNeGjuhe } from "../../../hooks/useEmratNeGjuhe";

type Skeda = "teArdhshme" | "teKaluara";

export default function TerminetEMia() {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const hapesiraETabeve = useHapesiraETabeve();
  const terminet = useTerminetEMia();
  const pritja = useListaImeEPritjes();
  const hapet = useHapjaEPare([terminet], [pritja]);
  const anulo = useAnuloTerminin();
  const online = useEshteOnline();
  const [iAnuluar, setIAnuluar] = useState<TerminiIKlientit | null>(null);
  const [skeda, setSkeda] = useState<Skeda>("teArdhshme");
  const [perTeAnuluar, setPerTeAnuluar] = useState<TerminiIKlientit | null>(
    null,
  );

  // Një termin është "i ardhshëm" derisa të mbarojë dhe të mos jetë mbyllur.
  const tani = useTani();
  const { teArdhshme, teKaluara } = useMemo(() => {
    const lista = terminet.data ?? [];
    const eArdhshme = (x: TerminiIKlientit) =>
      (x.statusi === "ne_pritje" || x.statusi === "konfirmuar") &&
      new Date(x.fillon_me).getTime() + x.kohezgjatja_min * 60_000 > tani;
    return {
      teArdhshme: lista
        .filter(eArdhshme)
        .sort((a, b) => a.fillon_me.localeCompare(b.fillon_me)),
      teKaluara: lista.filter((x) => !eArdhshme(x)),
    };
  }, [terminet.data, tani]);

  const lista = skeda === "teArdhshme" ? teArdhshme : teKaluara;
  const dukeNgarkuar = hapet || terminet.isPending;

  const skedat = (
    <View style={styles.skedat}>
      {(["teArdhshme", "teKaluara"] as const).map((s) => (
        <Pressable
          key={s}
          accessibilityRole="tab"
          accessibilityState={{ selected: skeda === s }}
          onPress={() => setSkeda(s)}
          style={[styles.skeda, skeda === s && styles.skedaAktive]}
        >
          <Text style={[styles.skedaTeksti, skeda === s && styles.skedaTekstiAktiv]}>
            {t(`terminetEMia.${s}`)}
            {s === "teArdhshme" && !dukeNgarkuar && teArdhshme.length > 0 ? ` · ${teArdhshme.length}` : ""}
          </Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        bounces={false}
        overScrollMode="never"
        data={hapet ? [] : lista}
        keyExtractor={(x) => x.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.lista, { paddingBottom: hapesiraETabeve }]}
        ItemSeparatorComponent={() => <View style={{ height: hapesira.md }} />}
        refreshControl={
          <RefreshControl
            refreshing={terminet.isRefetching}
            onRefresh={() => void terminet.refetch()}
            tintColor={ngjyrat.ari}
          />
        }
        ListHeaderComponent={
          hapet ? skedat : <>
            <RezervimetNePritje style={styles.siIshte} />
            {skeda === "teArdhshme" && teArdhshme[0] ? (
              <TerminiIRadhes termini={teArdhshme[0]} />
            ) : null}
            <KartaSiIshte terminet={terminet.data} style={styles.siIshte} />
            {skedat}

            {anulo.isError && (
              <GabimiIFormes
                mesazhi={mesazhiIGabimitTeRezervimit(anulo.error, t)}
              />
            )}
            {skeda === "teArdhshme" ? <ListaEPritjes /> : null}
          </>
        }
        renderItem={({ item, index }) => (
          <Animated.View>
            <KartaETerminit
              termini={item}
              iArdhshem={skeda === "teArdhshme"}
              onAnulo={() => setPerTeAnuluar(item)}
            />
          </Animated.View>
        )}
        ListEmptyComponent={
          dukeNgarkuar ? (
            online ? (
              <>
                {terminet.failureCount > 0 ? (
                  <Text style={styles.poProvohet}>{t("offline.poProvohet")}</Text>
                ) : null}
                <SkeletiITermineve />
              </>
            ) : (
              <Ngarkimi style={styles.ngarkimi} />
            )
          ) : terminet.isError ? (
            <View style={styles.bosh}>
              <Ikona
                emri={ikonat.gabim}
                madhesia={28}
                ngjyra={ngjyrat.tekstiDyte}
              />
              <Text style={styles.boshTeksti}>
                {t("pergjithshme.gabimPapritur")}
              </Text>
              <Butoni
                titulli={t("zbulo.provoPerseri")}
                varianti="dytesor"
                ikona={ikonat.kthe}
                onPress={() => terminet.refetch()}
              />
            </View>
          ) : (
            <View style={styles.bosh}>
              <View style={styles.boshIkona}>
                <Ikona
                  emri={ikonat.kalendar}
                  madhesia={30}
                  ngjyra={ngjyrat.ari}
                />
              </View>
              <Text style={styles.boshTitulli}>
                {skeda === "teArdhshme"
                  ? teKaluara.length > 0
                    ? t("terminetEMia.boshArdhshme")
                    : t("terminetEMia.boshTitulli")
                  : t("terminetEMia.boshKaluara")}
              </Text>
              {skeda === "teArdhshme" && (
                <>
                  <Text style={styles.boshTeksti}>
                    {teKaluara.length > 0
                      ? t("terminetEMia.boshArdhshmeTeksti")
                      : t("terminetEMia.boshTeksti")}
                  </Text>
                  <Butoni
                    titulli={t("profiliLokalit.rezervo")}
                    ikona={ikonat.kalendar}
                    onPress={() => router.navigate("/studio")}
                  />
                </>
              )}
            </View>
          )
        }
      />

      {perTeAnuluar && (
        <DialogKonfirmimi
          iDukshem
          titulli={t("terminetEMia.anuloTitulli")}
          mesazhi={t("terminetEMia.anuloMesazhi", {
            lokali: perTeAnuluar.lokali_emri,
            data: formatoDatenNeFjali(perTeAnuluar.data_lokale, t),
            ora: perTeAnuluar.ora_lokale,
          })}
          tekstiKonfirmimit={t("terminetEMia.anuloKonfirmo")}
          rrezik
          onAnulo={() => setPerTeAnuluar(null)}
          onKonfirmo={() => {
            const termini = perTeAnuluar;
            setPerTeAnuluar(null);
            anulo.mutate(termini.id, {
              // iOS s'hap një dritare derisa e mëparshmja po mbyllet.
              onSuccess: () => setTimeout(() => setIAnuluar(termini), 400),
            });
          }}
        />
      )}

      {iAnuluar ? (
        <FletaPasAnulimit
          terminiId={iAnuluar.id}
          onMbyll={() => setIAnuluar(null)}
          onRezervo={() => {
            const termini = iAnuluar;
            setIAnuluar(null);
            router.push({
              pathname: "/rezervo/berberi/[id]",
              params: {
                id: termini.berberi_id,
                emri: termini.berberi_emri,
                sherbimet: (termini.sherbimet_idte ?? [termini.sherbimi_id]).join(","),
              },
            });
          }}
        />
      ) : null}
    </View>
  );
}

// Ditët ku klienti pret një orë të lirë; kur lirohet, karta theksohet me "Rezervo".
function ListaEPritjes() {
  const { emriNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const lista = useListaImeEPritjes();
  const largohu = useLargohuNgaLista();

  if (!lista.data?.length) return null;

  return (
    <View style={styles.pritja}>
      <Text style={styles.pritjaTitulli}>{t("listaEPritjes.titulli")}</Text>
      <GabimiIFormes
        mesazhi={largohu.isError ? t("pergjithshme.gabimPapritur") : null}
      />
      {lista.data.map((h) => {
        const uLirua = h.njoftuar_me !== null;
        return (
          <View
            key={h.id}
            style={[styles.pritjaKarta, uLirua && styles.pritjaKartaELiruar]}
          >
            <View style={styles.pritjaKoka}>
              <Ikona
                emri={ikonat.zile}
                madhesia={16}
                ngjyra={uLirua ? ngjyrat.ari : ngjyrat.tekstiZbehte}
              />
              <View style={styles.kokaTeksti}>
                <Text style={styles.lokali} numberOfLines={1}>
                  {h.lokali_emri}
                </Text>
                <Text style={styles.sherbimi} numberOfLines={1}>
                  {emriNeGjuhe(h.sherbimi_emri)} · {formatoDaten(h.data, t)}
                </Text>
              </View>
            </View>
            <Text
              style={[
                styles.pritjaStatusi,
                uLirua && styles.pritjaStatusiILiruar,
              ]}
            >
              {uLirua
                ? `${t("listaEPritjes.uLirua")} ${t("listaEPritjes.uLiruaTeksti")}`
                : t("listaEPritjes.pret")}
            </Text>
            <View style={styles.veprimet}>
              {uLirua && (
                <Veprimi
                  ikona={ikonat.kalendar}
                  teksti={t("listaEPritjes.rezervo")}
                  theksuar
                  onPress={() =>
                    router.push({
                      pathname: "/rezervo/[lokaliId]",
                      params: {
                        lokaliId: h.lokali_id,
                        sherbimiId: h.sherbimi_id,
                        data: h.data,
                      },
                    })
                  }
                />
              )}
              <Veprimi
                ikona={ikonat.mbyll}
                teksti={t("listaEPritjes.largohu")}
                onPress={() => largohu.mutate(h.id)}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

type KartaProps = {
  termini: TerminiIKlientit;
  iArdhshem: boolean;
  onAnulo: () => void;
};

function KartaETerminit({ termini, iArdhshem, onAnulo }: KartaProps) {
  const { emriNeGjuhe, adresaNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const hapUdhezimet = useHapUdhezimet();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const mundTeAnulohet = termini.mund_te_anulohet ?? termini.mund_te_ndryshohet;

  return (
    <View style={styles.karta}>
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          router.push({
            pathname: "/lokali/[id]",
            params: { id: termini.lokali_id },
          })
        }
        style={styles.kartaKoka}
      >
        {termini.lokali_logo_url ? (
          <Image
            source={{ uri: termini.lokali_logo_url }}
            style={styles.logo}
            contentFit="cover"
          />
        ) : (
          <LogoStudio madhesia={44} />
        )}
        <View style={styles.kokaTeksti}>
          <Text style={styles.lokali} numberOfLines={1}>
            {termini.lokali_emri}
          </Text>
          <Text style={styles.sherbimi} numberOfLines={2}>
            {emriNeGjuhe(termini.sherbimi_emri)} ·{" "}
            {t("terminetEMia.me", {
              berberi: termini.berberi_emri.split(" ")[0],
            })}
          </Text>
        </View>
        <BadgeStatusi statusi={termini.statusi} />
      </Pressable>

      <View style={styles.koha}>
        <View style={styles.kohaPjesa}>
          <Ikona emri={ikonat.kalendar} madhesia={16} ngjyra={ngjyrat.ari} />
          <Text style={styles.kohaTeksti}>
            {formatoDaten(termini.data_lokale, t)}
          </Text>
        </View>
        <View style={styles.kohaPjesa}>
          <Ikona emri={ikonat.ora} madhesia={16} ngjyra={ngjyrat.ari} />
          <Text style={styles.kohaTeksti}>{termini.ora_lokale}</Text>
        </View>
        <View style={styles.cmimet}>
          {termini.zbritja_centa > 0 && !termini.shperblim && (
            <Text style={styles.cmimiIVjeter}>
              {formatoCmimin(termini.cmimi_baze_centa)}
            </Text>
          )}
          <Text style={styles.cmimi}>
            {termini.shperblim
              ? t("pagesa.falas")
              : formatoCmimin(termini.cmimi_centa)}
          </Text>
        </View>
      </View>

      {iArdhshem ? (
        <View style={styles.veprimet}>
          {termini.mund_te_ndryshohet ? (
            <Veprimi
              ikona={ikonat.ora}
              teksti={t("terminetEMia.ndrysho")}
              theksuar
              onPress={() =>
                router.push({
                  pathname: "/riplanifiko/[id]",
                  params: { id: termini.id },
                })
              }
            />
          ) : null}
          {!mundTeAnulohet && !termini.mund_te_ndryshohet ? (
            <Text style={styles.afati}>{t("terminetEMia.afatiKaloi")}</Text>
          ) : null}
          <Veprimi
            ikona={ikonat.harta}
            teksti={t("terminetEMia.udhezimet")}
            onPress={() =>
              hapUdhezimet({ lat: termini.lat, lng: termini.lng })
            }
          />
          {mundTeAnulohet ? (
            <Veprimi
              ikona={ikonat.anulo}
              teksti={t("terminetEMia.anulo")}
              rrezik
              onPress={onAnulo}
            />
          ) : null}
        </View>
      ) : null}
      {iArdhshem ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            const fillon = new Date(termini.fillon_me);
            void shtoNeKalendar({
              titulli: `${emriNeGjuhe(termini.sherbimi_emri)} · ${termini.lokali_emri}`,
              fillon,
              mbaron: new Date(
                fillon.getTime() + termini.kohezgjatja_min * 60_000,
              ),
              vendi: `${termini.lokali_emri}, ${adresaNeGjuhe(termini.lokali_adresa, termini.lokali_qyteti)}`,
              shenime: t("terminetEMia.me", { berberi: termini.berberi_emri }),
            });
          }}
          style={({ pressed }) => [
            styles.kalendari,
            pressed && { opacity: 0.6 },
          ]}
        >
          <Ikona emri={ikonat.kalendar} madhesia={16} ngjyra={ngjyrat.ari} />
          <Text style={styles.kalendariTeksti}>
            {t("terminetEMia.shtoNeKalendar")}
          </Text>
        </Pressable>
      ) : (
        <View style={styles.veprimet}>
          {termini.vleresimi_yjet ? (
            <View style={styles.vleresuar}>
              <Yjet vlera={termini.vleresimi_yjet} madhesia={15} />
            </View>
          ) : termini.mund_te_vleresohet ? (
            <Veprimi
              ikona={ikonat.yll}
              teksti={t("vleresimet.vlereso")}
              theksuar
              onPress={() =>
                router.push({
                  pathname: "/vlereso/[terminiId]",
                  params: { terminiId: termini.id },
                })
              }
            />
          ) : null}
          <Veprimi
            ikona={ikonat.kthe}
            teksti={t("terminetEMia.rezervoPerseri")}
            onPress={() =>
              router.push({
                pathname: "/rezervo/berberi/[id]",
                params: {
                  id: termini.berberi_id,
                  emri: termini.berberi_emri,
                  sherbimet: (
                    termini.sherbimet_idte ?? [termini.sherbimi_id]
                  ).join(","),
                },
              })
            }
          />
        </View>
      )}
    </View>
  );
}

type VeprimiProps = {
  ikona: EmriIkones;
  teksti: string;
  rrezik?: boolean;
  theksuar?: boolean;
  onPress: () => void;
};

function Veprimi({
  ikona,
  teksti,
  rrezik = false,
  theksuar = false,
  onPress,
}: VeprimiProps) {
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const ngjyra = rrezik
    ? ngjyrat.rrezik
    : theksuar
      ? ngjyrat.mbiAri
      : ngjyrat.teksti;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.veprimi,
        theksuar && styles.veprimiITheksuar,
        rrezik && styles.veprimiIRrezikut,
        pressed && styles.shtypur,
      ]}
    >
      <Ikona emri={ikona} madhesia={18} ngjyra={ngjyra} />
      <Text style={[styles.veprimiTeksti, { color: ngjyra }]}>{teksti}</Text>
    </Pressable>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    kalendari: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      marginTop: hapesira.md,
      paddingTop: hapesira.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: ngjyrat.kufiri,
    },
    kalendariTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.ari,
      fontSize: 15,
    },
    container: {
      flex: 1,
      backgroundColor: ngjyrat.sfondi,
    },
    titulli: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 30,
      letterSpacing: -0.6,
      paddingHorizontal: hapesira.xl,
      marginBottom: hapesira.lg,
    },
    siIshte: {
      marginBottom: hapesira.lg,
    },
    skedat: {
      flexDirection: "row",
      padding: 4,
      borderRadius: rrezja.md,
      backgroundColor: ngjyrat.siperfaqja,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      marginBottom: hapesira.md,
    },
    skeda: {
      flex: 1,
      height: 38,
      borderRadius: rrezja.sm,
      alignItems: "center",
      justifyContent: "center",
    },
    skedaAktive: {
      backgroundColor: ngjyrat.ari,
    },
    skedaTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      fontWeight: "700",
    },
    skedaTekstiAktiv: {
      color: ngjyrat.mbiAri,
    },
    lista: {
      padding: hapesira.xl,
      paddingTop: hapesira.sm,
    },
    poProvohet: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      lineHeight: 20,
      textAlign: "center",
      marginBottom: hapesira.md,
    },
    ngarkimi: {
      marginTop: hapesira.xxl,
    },
    karta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      padding: hapesira.lg,
      gap: hapesira.md,
    },
    kartaKoka: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    logo: {
      width: 44,
      height: 44,
      borderRadius: 22,
    },
    kokaTeksti: {
      flex: 1,
      gap: 2,
    },
    lokali: {
      color: ngjyrat.teksti,
      fontSize: 16,
      fontWeight: "800",
    },
    sherbimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
    },
    koha: {
      flexDirection: "row",
      alignItems: "center",
      // Me shkronja të mëdha çmimi kalon në rresht të ri, që të mos dalë nga shiriti.
      flexWrap: "wrap",
      columnGap: hapesira.lg,
      rowGap: 4,
      backgroundColor: ngjyrat.siperfaqja2,
      borderRadius: rrezja.md,
      paddingHorizontal: hapesira.md,
      paddingVertical: 10,
    },
    kohaPjesa: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    kohaTeksti: {
      color: ngjyrat.teksti,
      fontSize: 14,
      fontWeight: "700",
    },
    cmimet: {
      marginLeft: "auto",
      flexDirection: "row",
      alignItems: "baseline",
      gap: 6,
    },
    cmimi: {
      color: ngjyrat.teksti,
      fontSize: 15,
      fontWeight: "800",
    },
    cmimiIVjeter: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 12,
      textDecorationLine: "line-through",
    },
    pritja: {
      gap: hapesira.md,
      marginBottom: hapesira.lg,
    },
    pritjaTitulli: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.tekstiDyte,
      fontSize: 13,
      textTransform: "uppercase",
      letterSpacing: 0.8,
    },
    pritjaKarta: {
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      borderStyle: "dashed",
      padding: hapesira.lg,
      gap: hapesira.sm,
    },
    pritjaKartaELiruar: {
      borderStyle: "solid",
      borderColor: ngjyrat.ari,
      backgroundColor: ngjyrat.ariIErret,
    },
    pritjaKoka: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.md,
    },
    pritjaStatusi: {
      color: ngjyrat.tekstiZbehte,
      fontSize: 13,
    },
    pritjaStatusiILiruar: {
      color: ngjyrat.ari,
      fontWeight: "700",
    },
    vleresuar: {
      alignSelf: "center",
      height: 36,
      justifyContent: "center",
      paddingHorizontal: 4,
    },
    veprimiITheksuar: {
      borderColor: ngjyrat.ari,
      backgroundColor: ngjyrat.ari,
    },
    veprimiIRrezikut: {
      flexBasis: "100%",
      borderColor: ngjyrat.rrezikKufiri,
      backgroundColor: ngjyrat.rrezikSfond,
    },
    veprimet: {
      flexDirection: "row",
      alignItems: "stretch",
      flexWrap: "wrap",
      gap: hapesira.sm,
    },
    veprimi: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      // Gjerësia sipas tekstit, që të mos thyhet në telefona të ngushtë; bashkë mbushin rreshtin.
      flexGrow: 1,
      gap: 8,
      minHeight: 50,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: rrezja.md,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      backgroundColor: ngjyrat.siperfaqja2,
    },
    shtypur: {
      opacity: 0.75,
    },
    veprimiTeksti: {
      ...shkronjat.etiketeBold,
      flexShrink: 1,
      fontSize: 15,
      textAlign: "center",
    },
    afati: {
      flexBasis: "100%",
      color: ngjyrat.tekstiZbehte,
      fontSize: 13,
    },
    bosh: {
      alignItems: "center",
      gap: hapesira.sm,
      paddingVertical: hapesira.xxl,
    },
    boshIkona: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: hapesira.sm,
    },
    boshTitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 18,
    },
    boshTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      textAlign: "center",
      marginBottom: hapesira.md,
      maxWidth: 300,
    },
  });
