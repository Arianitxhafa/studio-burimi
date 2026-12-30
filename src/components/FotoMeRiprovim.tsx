import { Image, type ImageProps } from "expo-image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

const PROVAT_MAX = 4;
const PRITJA_MS = 1200;

// Një foto që nuk u shkarkua (rrjet i dobët) mbetej kuti bosh derisa mbyllej aplikacioni. Këtu
// provohet sërish vetë, çdo herë pas pak më shumë kohe. Ndërkohë shfaqet `rezerva`, nëse ka.
type Props = Omit<ImageProps, "onError" | "onLoad"> & { rezerva?: ReactNode };

export default function FotoMeRiprovim({ rezerva, ...props }: Props) {
  const [prova, setProva] = useState(0);
  const [deshtoi, setDeshtoi] = useState(false);
  const pritja = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (pritja.current) clearTimeout(pritja.current);
    },
    [],
  );

  function riprovo() {
    setDeshtoi(true);
    if (prova >= PROVAT_MAX) return;
    if (pritja.current) clearTimeout(pritja.current);
    pritja.current = setTimeout(
      () => setProva(prova + 1),
      PRITJA_MS * (prova + 1),
    );
  }

  // Çelësi i ri e ngarkon foton nga fillimi.
  const foto = <Image key={prova} {...props} onError={riprovo} onLoad={() => setDeshtoi(false)} />;
  if (!rezerva) return foto;
  return (
    <>
      {foto}
      {deshtoi ? <View style={styles.rezerva}>{rezerva}</View> : null}
    </>
  );
}

const styles = StyleSheet.create({
  rezerva: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "none",
  },
});
