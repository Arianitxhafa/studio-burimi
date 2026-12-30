import { useTranslation } from "react-i18next";
import { ActivityIndicator, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { useTema } from "../context/TemaContext";
import { useEshteOnline } from "../lib/lidhja";

// Rrotullimi i një liste që po ngarkohet. Pa internet thotë arsyen, në vend që të rrotullohet pa
// fund; kur kthehet lidhja, ngarkimi vazhdon vetë.
export default function Ngarkimi({ style }: { style?: StyleProp<ViewStyle> }) {
  const { t } = useTranslation();
  const { ngjyrat } = useTema();
  const online = useEshteOnline();
  if (online) return <ActivityIndicator color={ngjyrat.ari} style={style} />;
  return <Text style={[styles.teksti, { color: ngjyrat.tekstiDyte }, style]}>{t("offline.duhetInterneti")}</Text>;
}

const styles = StyleSheet.create({
  teksti: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
});
