import { useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance, type StyleProp, type ViewStyle } from "react-native";
import { prekja } from "../lib/prekja";
import { hapesira } from "../theme";
import Ikona, { ikonat } from "./Ikona";

type Props = {
  children: ReactNode;
  // Gjerësia e një elementi bashkë me hapësirën: sa lëviz një prekje e shigjetës.
  hapi: number;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
};

// Rresht horizontal me shigjeta mbi skajet: duken vetëm në anën ku ka ende për të parë, që të mos
// mendohet se janë vetëm ato që zënë ekranin.
export default function RreshtMeShigjeta({ children, hapi, style, contentContainerStyle }: Props) {
  const { t } = useTranslation();
  const rreshti = useRef<ScrollViewInstance>(null);
  const vendi = useRef(0);
  const [gjeresia, setGjeresia] = useState(0);
  const [permbajtja, setPermbajtja] = useState(0);
  const [kaMajtas, setKaMajtas] = useState(false);
  const [neFund, setNeFund] = useState(false);
  const kaDjathtas = gjeresia > 0 && permbajtja > gjeresia + 8 && !neFund;

  function leviz(drejtimi: 1 | -1) {
    prekja.lehte();
    const fundi = Math.max(0, permbajtja - gjeresia);
    const synimi = Math.max(0, (Math.round(vendi.current / hapi) + drejtimi) * hapi);
    // Kur mbetet më pak se gjysmë fotoje, shkohet drejt në fund, pa një prekje të kotë.
    const x = fundi - synimi < hapi / 2 ? fundi : synimi;
    rreshti.current?.scrollTo({ x, animated: true });
  }

  return (
    <View style={style}>
      <ScrollView
        ref={rreshti}
        bounces={false}
        overScrollMode="never"
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={hapi}
        decelerationRate="fast"
        scrollEventThrottle={32}
        onLayout={(e) => setGjeresia(e.nativeEvent.layout.width)}
        onContentSizeChange={(w) => setPermbajtja(w)}
        onScroll={(e) => {
          const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
          vendi.current = contentOffset.x;
          setKaMajtas(contentOffset.x > 8);
          setNeFund(contentOffset.x + layoutMeasurement.width >= contentSize.width - 8);
        }}
        contentContainerStyle={contentContainerStyle}
      >
        {children}
      </ScrollView>
      {kaMajtas ? (
        <Shigjeta ana="majtas" etiketa={t("portofoli.teMeparshmet")} onPress={() => leviz(-1)} />
      ) : null}
      {kaDjathtas ? <Shigjeta ana="djathtas" etiketa={t("portofoli.teTjerat")} onPress={() => leviz(1)} /> : null}
    </View>
  );
}

function Shigjeta({ ana, etiketa, onPress }: { ana: "majtas" | "djathtas"; etiketa: string; onPress: () => void }) {
  return (
    <View pointerEvents="box-none" style={[styles.skaji, ana === "majtas" ? styles.majtas : styles.djathtas]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={etiketa}
        hitSlop={8}
        onPress={onPress}
        style={({ pressed }) => [styles.butoni, pressed && styles.shtypur]}
      >
        <Ikona emri={ikonat[ana]} madhesia={20} ngjyra="#111111" />
      </Pressable>
    </View>
  );
}

// Mbi foto, ndaj të bardha në të dy temat.
const styles = StyleSheet.create({
  skaji: {
    position: "absolute",
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  majtas: {
    left: hapesira.sm,
  },
  djathtas: {
    right: hapesira.sm,
  },
  butoni: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  shtypur: {
    opacity: 0.8,
  },
});
