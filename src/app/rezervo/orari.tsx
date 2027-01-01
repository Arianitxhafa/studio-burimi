import { router, Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSot } from "../../hooks/useSot";
import { useTani } from "../../hooks/useTani";
import { useHapjaEPare } from "../../hooks/useHapjaEPare";
import { useLokali } from "../../api/lokalet";
import {
  useOraretEBerberit,
  useRezervoMeSherbime,
  useTotaliIRezervimit,
  type OraEBerberit,
} from "../../api/rezervimi";
import { hiqTeRefuzuarat, ruajNePritje, useRezervimetNePritje } from "../../api/rezervimetNePritje";
import { useSherbimet } from "../../api/sherbimet";
import { useDergoStilin } from "../../api/stili";
import { mesazhiIGabimitTeRezervimit, useTerminetEMia } from "../../api/terminet";
import Butoni from "../../components/Butoni";
import EkraniINgarkimit from "../../components/EkraniINgarkimit";
import Ikona, { ikonat } from "../../components/Ikona";
import { GabimiIFormes } from "../../components/KornizaAuth";
import KalendariIMuajit from "../../components/KalendariIMuajit";
import KonfirmimiMeStil from "../../components/KonfirmimiMeStil";
import ShiritiIBerberit from "../../components/ShiritiIBerberit";
import Ngarkimi from "../../components/Ngarkimi";
import { useAuth } from "../../context/AuthContext";
import { useStilet, useTema } from "../../context/TemaContext";
import { formatoDaten, formatoDatenNeFjali, shtoDite } from "../../lib/datat";
import { formatoCmimin, formatoKohezgjatjen } from "../../lib/formatimi";
import { eshteOnline, kontrolloLidhjen, useEshteOnline } from "../../lib/lidhja";
import { prekja } from "../../lib/prekja";
import { eshteRefuzim, eshteVone, KALOI, nePritjeNeDite } from "../../lib/radhaERezervimeve";
import { useLevizja } from "../../lib/levizjet";
import { stiliIMbajtur } from "../../lib/stiliNgaAsistenti";
import { STUDIO_ID } from "../../lib/studio";
import { rezervimiNeDite } from "../../lib/vizitat";
import { hapesira, rrezja, shkronjat, type Ngjyrat } from "../../theme";
import { useEmratNeGjuhe } from "../../hooks/useEmratNeGjuhe";

const DITE_PERPARA = 30;

// Orari i rezervimit: ditët me shigjeta, të gjitha orët e berberit me statusin e tyre (e lirë, në
// pritje, e rezervuar) dhe legjenda poshtë. Vetëm orët e lira zgjidhen; konfirmimi rezervon në server.
export default function OrariIRezervimit() {
  const { emriNeGjuhe } = useEmratNeGjuhe();
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const styles = useStilet(krijoStilet);
  const insets = useSafeAreaInsets();
  const {
    berberiId,
    emri,
    sherbimet: sherbimetParam = "",
    data: dataParam,
    ora: oraParam,
    stili: stiliParam,
  } = useLocalSearchParams<{
    berberiId: string;
    emri?: string;
    sherbimet?: string;
    // Nga asistenti: dita dhe ora e gjetur zgjidhen vetë, nëse janë ende të lira.
    data?: string;
    ora?: string;
    // Stili i zgjedhur te Asistenti (shih lib/stiliNgaAsistenti).
    stili?: string;
  }>();
  const idteESherbimeve = useMemo(
    () => sherbimetParam.split(",").filter(Boolean),
    [sherbimetParam],
  );
  const sherbimet = useSherbimet(STUDIO_ID);
  const studio = useLokali(STUDIO_ID).data;
  const teZgjedhurat = idteESherbimeve
    .map((sid) => (sherbimet.data ?? []).find((s) => s.id === sid))
    .filter((s) => s !== undefined);
  const kohezgjatja = teZgjedhurat.reduce(
    (shuma, s) => shuma + s.kohezgjatja_min + s.pushimi_pas_min,
    0,
  );
  const totaliBaze = teZgjedhurat.reduce((shuma, s) => shuma + s.cmimi_centa, 0);

  const sot = useSot();
  const [data, setData] = useState(() =>
    dataParam &&
    /^\d{4}-\d{2}-\d{2}$/.test(dataParam) &&
    dataParam >= sot &&
    dataParam <= shtoDite(sot, DITE_PERPARA)
      ? dataParam
      : sot,
  );
  if (data < sot) setData(sot);
  const [oraEZgjedhur, setOra] = useState<OraEBerberit | null>(null);
  const [oraNgaAsistenti, setOraNgaAsistenti] = useState<string | null>(
    oraParam ?? null,
  );
  const oret = useOraretEBerberit(berberiId, data, kohezgjatja);
  // Një rezervim në ditë: kur klienti e ka tashmë, në vend të orëve del termini i tij.
  const teMiat = useTerminetEMia();
  const hapet = useHapjaEPare([sherbimet, oret], [teMiat]);
  const terminiIDites = rezervimiNeDite(teMiat.data, data);
  const perdoruesiId = useAuth().sesioni?.user.id;
  // Edhe rezervimi që pret internetin e zë ditën: serveri do ta pranonte vetëm njërin.
  const radha = useRezervimetNePritje(perdoruesiId);
  const nePritje = nePritjeNeDite(radha, data);
  const refuzimi = radha.find((r) => r.data === data)?.refuzimi ?? null;
  const oraEZene = terminiIDites?.ora_lokale ?? nePritje?.ora;
  const online = useEshteOnline();
  const tani = useTani();
  // Pa internet orët janë ato të ruajturat: ato që kanë kaluar ndërkohë s'janë më të lira.
  const lista = (oret.data ?? []).map((o) =>
    !online && o.statusi === "e_lire" && eshteVone(o.fillon_me, tani) ? { ...o, statusi: "kaluar" as const } : o,
  );
  const ora =
    oraEZgjedhur ??
    (oraNgaAsistenti && !oraEZene
      ? (lista.find(
          (o) => o.ora === oraNgaAsistenti && o.statusi === "e_lire",
        ) ?? null)
      : null);
  // Çmimi që do të paguajë klienti, me promocionin e orës së zgjedhur.
  const totali =
    useTotaliIRezervimit(STUDIO_ID, teZgjedhurat, ora?.fillon_me ?? null) ??
    totaliBaze;
  const rezervo = useRezervoMeSherbime();
  const [uRezervua, setURezervua] = useState(false);
  const [uRuajt, setURuajt] = useState(false);
  const [poRuhet, setPoRuhet] = useState(false);
  const [gabimRuajtja, setGabimRuajtja] = useState(false);
  const [kalendari, setKalendari] = useState(false);
  // Kur rezervimi nisi nga Asistenti, para dërgimit del çka i shkon berberit.
  const [konfirmimi, setKonfirmimi] = useState(false);
  const [stiliUHoq, setStiliUHoq] = useState(false);
  const [dergoFoton, setDergoFoton] = useState(false);
  const stiliNgaAsistenti = stiliIMbajtur(stiliParam);
  const stili = stiliUHoq ? null : stiliNgaAsistenti;
  const stiliPerBerberin = stili ? { ...stili, fotoUri: dergoFoton ? stili.fotoUri : null } : null;
  const dergimiIStilit = useDergoStilin();
  const shfaqja = useLevizja("shfaqja");
  const dataEFundit = shtoDite(sot, DITE_PERPARA);
  // Lidhja u kthye ndërsa ekrani i ruajtjes ishte i hapur: tregohet si përfundoi dërgimi.
  if (uRuajt && !nePritje) {
    setURuajt(false);
    if (refuzimi) setOra(null);
    else setURezervua(true);
  }

  function ndryshoDiten(dite: number) {
    prekja.zgjedhje();
    setOra(null);
    setOraNgaAsistenti(null);
    rezervo.reset();
    setData((d) => shtoDite(d, dite));
  }

  // Pa internet rezervimi ruhet në telefon dhe dërgohet vetë kur kthehet lidhja.
  async function ruaj(zgjedhja: OraEBerberit) {
    if (!perdoruesiId) return;
    try {
      await ruajNePritje({
        perdoruesiId,
        berberiId,
        berberiEmri: emri ?? "",
        sherbimet: idteESherbimeve,
        data,
        ora: zgjedhja.ora,
        fillonMe: zgjedhja.fillon_me,
        cmimiCenta: totali,
        stili: stiliPerBerberin,
      });
      prekja.sukses();
      rezervo.reset();
      setURuajt(true);
    } catch {
      prekja.gabim();
      setGabimRuajtja(true);
    }
  }

  async function konfirmo() {
    if (!ora || !berberiId || poRuhet) return;
    setGabimRuajtja(false);
    // Ora e gjetur nga asistenti ngurtësohet: pas rezervimit s'është më "e lirë" dhe do të humbiste.
    setOra(ora);
    setOraNgaAsistenti(null);
    if (!eshteOnline()) {
      setPoRuhet(true);
      const kaLidhje = await kontrolloLidhjen();
      if (!kaLidhje) await ruaj(ora);
      setPoRuhet(false);
      if (!kaLidhje) return;
    }
    rezervo.mutate(
      {
        berberiId,
        sherbimet: idteESherbimeve,
        fillonMe: ora.fillon_me,
        shenime: null,
      },
      {
        onSuccess: (terminiId) => {
          prekja.sukses();
          if (stiliPerBerberin && perdoruesiId) {
            dergimiIStilit.mutate({ terminiId, klientiId: perdoruesiId, stili: stiliPerBerberin });
          }
          setURezervua(true);
          if (perdoruesiId) void hiqTeRefuzuarat(perdoruesiId, data);
        },
        onError: (gabimi) => {
          // Serveri s'u arrit (lidhja u ndërpre rrugës): ruhet, dhe para ridërgimit shihet a kishte arritur.
          const kodi = (gabimi as { code?: string }).code;
          if (!kodi) {
            void ruaj(ora);
            return;
          }
          prekja.gabim();
          if (eshteRefuzim(kodi)) {
            setOra(null);
            setKonfirmimi(false);
          }
        },
      },
    );
  }

  if ((uRezervua || uRuajt) && ora) {
    return (
      <View
        style={[
          styles.container,
          styles.suksesi,
          { paddingBottom: insets.bottom + hapesira.xl },
        ]}
      >
        <Stack.Screen
          options={{
            title: "",
            headerBackVisible: false,
            unstable_headerLeftItems: () => [],
            gestureEnabled: false,
          }}
        />
        <Animated.View key={uRuajt ? "ruajtur" : "rezervuar"} style={[styles.suksesiRrethi, shfaqja]}>
          <Ikona emri={uRuajt ? ikonat.kohezgjatja : ikonat.konfirmo} madhesia={46} ngjyra={ngjyrat.mbiAri} />
        </Animated.View>
        <Animated.Text style={styles.suksesiTitulli}>
          {t(
            uRuajt
              ? "radha.uRuajtTitulli"
              : studio?.pranimi_automatik
                ? "rezervimi.suksesTitulli"
                : "rezervimi.suksesTitulliPritje",
          )}
        </Animated.Text>
        <Animated.Text style={styles.suksesiTeksti}>
          {uRuajt
            ? t("radha.uRuajtTeksti")
            : studio?.pranimi_automatik
            ? t("rezervimi.suksesKonfirmuar", {
                data: formatoDatenNeFjali(data, t),
                ora: ora.ora,
              })
            : t("rezervimi.suksesPritje", {
                data: formatoDatenNeFjali(data, t),
                ora: ora.ora,
              })}
        </Animated.Text>
        <Animated.View style={styles.bileta}>
          <Text style={styles.biletaOra}>{ora.ora}</Text>
          <Text style={styles.biletaTeksti}>
            {formatoDaten(data, t)} · {emri}
          </Text>
          <Text style={styles.biletaSherbimet} numberOfLines={2}>
            {teZgjedhurat
              .map((s) => emriNeGjuhe(s.emri, s.emri_en))
              .join(" + ")}{" "}
            · {formatoCmimin(totali)}
          </Text>
          <ShiritiIBerberit
            gjeresia={56}
            lartesia={6}
            style={styles.biletaShtylla}
          />
        </Animated.View>
        {dergimiIStilit.isError ? (
          <View style={styles.stiliGabim}>
            <GabimiIFormes mesazhi={t("stili.gabimDergimi")} />
            <Butoni
              titulli={t("zbulo.provoPerseri")}
              varianti="dytesor"
              ikona={ikonat.kthe}
              onPress={() => dergimiIStilit.mutate(dergimiIStilit.variables)}
            />
          </View>
        ) : null}
        <Animated.View style={styles.suksesiButonat}>
          <Butoni
            titulli={t("rezervimi.shikoTerminet")}
            ikona={ikonat.kalendar}
            onPress={() => {
              router.dismissAll();
              router.navigate("/terminet-e-mia");
            }}
          />
          <Butoni
            titulli={t("rezervimi.kthehuBallina")}
            varianti="dytesor"
            onPress={() => {
              router.dismissAll();
              router.navigate("/ballina");
            }}
          />
        </Animated.View>
      </View>
    );
  }

  if (hapet) {
    return (
      <>
        <Stack.Screen options={{ title: t("rezervimi.orariTitulli") }} />
        <EkraniINgarkimit pyetjet={[]} />
      </>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: t("rezervimi.orariTitulli") }} />
      <ScrollView
        bounces={false}
        overScrollMode="never"
        contentContainerStyle={[
          styles.permbajtja,
          { paddingBottom: insets.bottom + 170 },
        ]}
      >
        <Animated.View style={styles.ditet}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("rezervimi.ditaEMeparshme")}
            disabled={data <= sot}
            onPress={() => ndryshoDiten(-1)}
            style={[styles.shigjeta, data <= sot && styles.joAktiv]}
          >
            <Ikona emri={ikonat.majtas} madhesia={18} ngjyra={ngjyrat.teksti} />
          </Pressable>
          {/* Data hap kalendarin e muajit. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${formatoDaten(data, t)}. ${t("kalendari.hapKalendarin")}`}
            onPress={() => setKalendari(true)}
            style={({ pressed }) => [styles.data, pressed && styles.oraShtypur]}
          >
            <Ikona emri={ikonat.kalendar} madhesia={15} ngjyra={ngjyrat.ari} />
            <Text
              style={styles.dataTeksti}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {formatoDaten(data, t)}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("rezervimi.ditaETjeter")}
            disabled={data >= dataEFundit}
            onPress={() => ndryshoDiten(1)}
            style={styles.shigjeta}
          >
            <Ikona
              emri={ikonat.djathtas}
              madhesia={18}
              ngjyra={ngjyrat.teksti}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={data === sot}
            onPress={() => {
              prekja.zgjedhje();
              setOra(null);
              setOraNgaAsistenti(null);
              rezervo.reset();
              setData(sot);
            }}
            style={[styles.sot, data === sot && styles.joAktiv]}
          >
            <Text style={styles.sotTeksti}>{t("koha.sot")}</Text>
          </Pressable>
        </Animated.View>

        <Text style={styles.ditaETitulli}>{t("tabs.terminet")}</Text>
        <Text style={styles.kohezgjatja}>
          {formatoDaten(data, t)} · {emri} · {formatoKohezgjatjen(kohezgjatja)}
        </Text>

        {oraEZene ? (
          <View style={styles.bosh}>
            <Ikona
              emri={ikonat.kalendar}
              madhesia={26}
              ngjyra={ngjyrat.ari}
            />
            <Text style={styles.keTermin}>
              {t(terminiIDites ? "rezervimi.keTermin" : "radha.keNePritje", { ora: oraEZene })}
            </Text>
            <Text style={styles.boshTeksti}>
              {t("rezervimi.keTerminTeksti")}
            </Text>
            <View style={styles.keTerminButoni}>
              <Butoni
                titulli={t("rezervimi.shikoTerminet")}
                varianti="dytesor"
                onPress={() => {
                  router.dismissAll();
                  router.navigate("/terminet-e-mia");
                }}
              />
            </View>
          </View>
        ) : !oret.data && (oret.isError || sherbimet.isError) ? (
          <EkraniINgarkimit pyetjet={[sherbimet, oret]} />
        ) : oret.isPending ? (
          <Ngarkimi style={styles.ngarkimi} />
        ) : lista.length === 0 ? (
          <Animated.View style={styles.bosh}>
            <Ikona
              emri={ikonat.ora}
              madhesia={26}
              ngjyra={ngjyrat.tekstiDyte}
            />
            <Text style={styles.boshTeksti}>{t("rezervimi.nukPunon")}</Text>
          </Animated.View>
        ) : (
          <View key={data} style={styles.rrjeta}>
            {lista.map((o, i) => (
              <Animated.View key={o.fillon_me} style={styles.qeliza}>
                <Ora
                  ora={o}
                  zgjedhur={ora?.fillon_me === o.fillon_me}
                  onZgjidh={() => {
                    prekja.zgjedhje();
                    rezervo.reset();
                    setOra(o);
                  }}
                />
              </Animated.View>
            ))}
          </View>
        )}

        {oraEZene ? null : (
          <>
            <View style={styles.legjenda}>
              <Legjenda statusi="e_lire" teksti={t("rezervimi.eLire")} />
              <Legjenda statusi="ne_pritje" teksti={t("rezervimi.nePritje")} />
              <Legjenda
                statusi="e_rezervuar"
                teksti={t("rezervimi.eRezervuar")}
              />
            </View>
            <Text style={styles.shenimi}>{t("rezervimi.shenimiPritjes")}</Text>
          </>
        )}
      </ScrollView>

      {kalendari ? (
        <KalendariIMuajit
          key={data}
          iDukshem
          data={data}
          min={sot}
          max={dataEFundit}
          onMbyll={() => setKalendari(false)}
          onZgjidh={(d) => {
            setKalendari(false);
            if (d === data) return;
            setOra(null);
            setOraNgaAsistenti(null);
            rezervo.reset();
            setData(d);
          }}
        />
      ) : null}

      {konfirmimi && ora ? (
        <KonfirmimiMeStil
          koha={`${formatoDaten(data, t)} · ${ora.ora}`}
          detajet={[
            teZgjedhurat.map((s) => emriNeGjuhe(s.emri, s.emri_en)).join(" + "),
            t("terminetEMia.me", { berberi: (emri ?? "").split(" ")[0] }),
            formatoCmimin(totali),
          ].join(" · ")}
          stili={stili}
          dergoFoton={dergoFoton}
          onDergoFoton={(po) => {
            prekja.zgjedhje();
            setDergoFoton(po);
          }}
          onHiqStilin={() => {
            setStiliUHoq(true);
            setDergoFoton(false);
          }}
          gabimi={
            gabimRuajtja
              ? t("radha.gabimRuajtja")
              : rezervo.isError && (rezervo.error as { code?: string }).code
                ? mesazhiIGabimitTeRezervimit(rezervo.error, t)
                : null
          }
          ngarkohet={rezervo.isPending || poRuhet}
          onDergo={() => void konfirmo()}
          onMbyll={() => setKonfirmimi(false)}
        />
      ) : null}

      <Animated.View
        style={[styles.fundi, { paddingBottom: insets.bottom + hapesira.md }]}
      >
        {gabimRuajtja ? <GabimiIFormes mesazhi={t("radha.gabimRuajtja")} /> : null}
        {refuzimi && !ora && !oraEZene ? (
          <GabimiIFormes
            mesazhi={refuzimi === KALOI ? t("radha.kaloi") : mesazhiIGabimitTeRezervimit({ code: refuzimi }, t)}
          />
        ) : null}
        {rezervo.isError && (rezervo.error as { code?: string }).code ? (
          <GabimiIFormes
            mesazhi={mesazhiIGabimitTeRezervimit(rezervo.error, t)}
          />
        ) : null}
        {ora ? (
          <Animated.Text key={ora.fillon_me} style={styles.permbledhja}>
            {formatoDaten(data, t)} · {ora.ora} · {formatoCmimin(totali)}
          </Animated.Text>
        ) : null}
        <Butoni
          titulli={ora ? t(stiliNgaAsistenti ? "konfirmimiMeStil.vazhdo" : "rezervimi.konfirmo") : t("rezervimi.zgjidhOren")}
          joAktiv={!ora || Boolean(oraEZene) || teZgjedhurat.length === 0}
          ngarkohet={rezervo.isPending || poRuhet}
          onPress={() => (stiliNgaAsistenti ? setKonfirmimi(true) : void konfirmo())}
        />
      </Animated.View>
    </View>
  );
}

function Ora({
  ora,
  zgjedhur,
  onZgjidh,
}: {
  ora: OraEBerberit;
  zgjedhur: boolean;
  onZgjidh: () => void;
}) {
  const { t } = useTranslation();
  const styles = useStilet(krijoStilet);
  const ngjyratEOres = useNgjyratEOres();
  const eLire = ora.statusi === "e_lire";
  // Orët që kanë kaluar ose jashtë orarit s'kanë etiketë dhe mbeten gri.
  const meta =
    ora.statusi in ngjyratEOres
      ? ngjyratEOres[ora.statusi as keyof typeof ngjyratEOres]
      : null;
  const etiketa =
    ora.statusi === "e_lire"
      ? t(zgjedhur ? "rezervimi.eZgjedhur" : "rezervimi.eLire")
      : ora.statusi === "ne_pritje"
        ? t("rezervimi.nePritje")
        : ora.statusi === "e_rezervuar"
          ? t("rezervimi.eRezervuar")
          : null;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: zgjedhur, disabled: !eLire }}
      accessibilityLabel={etiketa ? `${ora.ora}, ${etiketa}` : ora.ora}
      disabled={!eLire}
      onPress={onZgjidh}
      style={({ pressed }) => [
        styles.ora,
        meta
          ? { backgroundColor: meta.sfondi, borderColor: meta.ngjyra }
          : styles.oraJoAktive,
        zgjedhur && styles.oraZgjedhur,
        pressed && styles.oraShtypur,
      ]}
    >
      <Text
        style={[
          styles.oraTeksti,
          !meta && styles.tekstiJoAktiv,
          meta && !eLire && { color: meta.ngjyra },
          ora.statusi === "e_rezervuar" && styles.tekstiERezervuar,
          zgjedhur && styles.oraTekstiZgjedhur,
        ]}
      >
        {ora.ora}
      </Text>
      {etiketa ? (
        <Text
          style={[
            styles.oraStatusi,
            meta && { color: meta.ngjyra },
            zgjedhur && styles.oraTekstiZgjedhur,
          ]}
          numberOfLines={1}
        >
          {etiketa}
        </Text>
      ) : null}
    </Pressable>
  );
}

// E lirë jeshile, në pritje e verdhë, e rezervuar e kuqe: të njëjtat ngjyra te orët dhe te legjenda.
function useNgjyratEOres() {
  const { statusetMeta } = useTema();
  return {
    e_lire: statusetMeta.konfirmuar,
    ne_pritje: statusetMeta.ne_pritje,
    e_rezervuar: statusetMeta.anuluar,
  };
}

function Legjenda({
  statusi,
  teksti,
}: {
  statusi: "e_lire" | "ne_pritje" | "e_rezervuar";
  teksti: string;
}) {
  const styles = useStilet(krijoStilet);
  const { ngjyra } = useNgjyratEOres()[statusi];
  return (
    <View style={styles.legjendaRreshti}>
      <View style={[styles.legjendaPika, { backgroundColor: ngjyra }]} />
      <Text style={styles.legjendaTeksti}>{teksti}</Text>
    </View>
  );
}

const krijoStilet = (ngjyrat: Ngjyrat) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: ngjyrat.sfondi,
    },
    permbajtja: {
      padding: hapesira.xl,
    },
    ditet: {
      flexDirection: "row",
      alignItems: "center",
      gap: hapesira.sm,
    },
    shigjeta: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: ngjyrat.siperfaqja,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      alignItems: "center",
      justifyContent: "center",
    },
    data: {
      flex: 1,
      height: 48,
      borderRadius: 24,
      backgroundColor: ngjyrat.siperfaqja,
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingHorizontal: hapesira.sm,
    },
    ditaETitulli: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 24,
      marginTop: hapesira.xl,
    },
    dataTeksti: {
      ...shkronjat.titullBold,
      flexShrink: 1,
      color: ngjyrat.teksti,
      fontSize: 16,
    },
    sot: {
      height: 48,
      borderRadius: 24,
      paddingHorizontal: hapesira.lg,
      backgroundColor: ngjyrat.ariIErret,
      alignItems: "center",
      justifyContent: "center",
    },
    sotTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.ari,
      fontSize: 15,
    },
    joAktiv: {
      opacity: 0.4,
    },
    kohezgjatja: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      marginTop: 4,
      marginBottom: hapesira.lg,
    },
    ngarkimi: {
      marginTop: hapesira.xxl,
    },
    bosh: {
      alignItems: "center",
      gap: hapesira.sm,
      paddingVertical: hapesira.xxl,
    },
    keTermin: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 18,
      textAlign: "center",
    },
    keTerminButoni: {
      alignSelf: "stretch",
      marginTop: hapesira.md,
    },
    boshTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      textAlign: "center",
    },
    rrjeta: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      rowGap: hapesira.md,
    },
    qeliza: {
      width: "31.5%",
    },
    ora: {
      height: 72,
      gap: 2,
      borderRadius: 20,
      borderCurve: "continuous",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
    },
    oraJoAktive: {
      backgroundColor: ngjyrat.siperfaqja2,
      borderColor: ngjyrat.siperfaqja2,
      opacity: 0.6,
    },
    oraZgjedhur: {
      backgroundColor: ngjyrat.ari,
      borderColor: ngjyrat.ari,
    },
    oraStatusi: {
      ...shkronjat.etiketeBold,
      fontSize: 13,
    },
    oraShtypur: {
      opacity: 0.8,
    },
    oraTeksti: {
      ...shkronjat.titullBold,
      color: ngjyrat.teksti,
      fontSize: 18,
      fontVariant: ["tabular-nums"],
    },
    tekstiERezervuar: {
      textDecorationLine: "line-through",
    },
    tekstiJoAktiv: {
      color: ngjyrat.tekstiZbehte,
    },
    oraTekstiZgjedhur: {
      color: ngjyrat.mbiAri,
    },
    legjenda: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: hapesira.lg,
      marginTop: hapesira.xl,
    },
    legjendaRreshti: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    legjendaPika: {
      width: 14,
      height: 14,
      borderRadius: 7,
    },
    legjendaTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
    },
    shenimi: {
      color: ngjyrat.tekstiDyte,
      fontSize: 14,
      lineHeight: 20,
      marginTop: hapesira.md,
    },
    stiliGabim: {
      alignSelf: "stretch",
      gap: hapesira.sm,
      marginTop: hapesira.lg,
    },
    fundi: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: hapesira.xl,
      paddingTop: hapesira.md,
      gap: hapesira.sm,
      backgroundColor: ngjyrat.sfondi,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: ngjyrat.kufiri,
    },
    permbledhja: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 15,
      textAlign: "center",
    },
    suksesi: {
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: hapesira.xl,
      gap: hapesira.md,
    },
    suksesiRrethi: {
      width: 104,
      height: 104,
      borderRadius: 52,
      backgroundColor: ngjyrat.ari,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: hapesira.md,
    },
    suksesiTitulli: {
      ...shkronjat.titull,
      color: ngjyrat.teksti,
      fontSize: 28,
      textAlign: "center",
    },
    suksesiTeksti: {
      color: ngjyrat.tekstiDyte,
      fontSize: 16,
      lineHeight: 22,
      textAlign: "center",
    },
    bileta: {
      alignSelf: "stretch",
      backgroundColor: ngjyrat.siperfaqja,
      borderRadius: rrezja.lg,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: ngjyrat.kufiri,
      padding: hapesira.lg,
      marginTop: hapesira.md,
    },
    biletaOra: {
      ...shkronjat.titull,
      color: ngjyrat.ari,
      fontSize: 44,
      lineHeight: 48,
      letterSpacing: -1.4,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    biletaTeksti: {
      ...shkronjat.etiketeBold,
      color: ngjyrat.teksti,
      fontSize: 17,
    },
    biletaSherbimet: {
      color: ngjyrat.tekstiDyte,
      fontSize: 15,
      marginTop: 2,
    },
    biletaShtylla: {
      marginTop: hapesira.md,
    },
    suksesiButonat: {
      alignSelf: "stretch",
      gap: hapesira.sm,
      marginTop: hapesira.lg,
    },
  });
