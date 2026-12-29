import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type Ref } from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";

type FaqjaERe = { injectJavaScript: (kodi: string) => void };

type Props = {
  ref?: Ref<FaqjaERe>;
  source: { html: string };
  style?: StyleProp<ViewStyle>;
  onMessage?: (n: { nativeEvent: { data: string } }) => void;
};

// Ura e WebView-it për faqen brenda iframe-it: e njëjta faqe punon pa ndryshime në telefon dhe në web.
const URA =
  "<script>window.ReactNativeWebView={postMessage:function(m){parent.postMessage(m,location.origin)}};</script>";

// Në web WebView-i nuk ekziston: faqja hapet në një iframe, me të njëjtat komanda dhe mesazhe.
export function FaqjaWeb({ ref, source, style, onMessage }: Props) {
  const korniza = useRef<HTMLIFrameElement>(null);

  useImperativeHandle(
    ref,
    () => ({
      injectJavaScript: (kodi) => {
        // Faqja është e aplikacionit, me të njëjtën origjinë.
        const dritarja = korniza.current?.contentWindow as (Window & { eval: (k: string) => unknown }) | null;
        dritarja?.eval(kodi);
      },
    }),
    [],
  );

  const prano = useEffectEvent((n: MessageEvent) => {
    if (n.source !== korniza.current?.contentWindow || typeof n.data !== "string") return;
    onMessage?.({ nativeEvent: { data: n.data } });
  });
  useEffect(() => {
    const degjuesi = (n: MessageEvent) => prano(n);
    window.addEventListener("message", degjuesi);
    return () => window.removeEventListener("message", degjuesi);
  }, []);

  // Adresë "blob:" e jo "srcDoc": MapLibre s'i nis punëtorët që vizatojnë rrugët pa origjinë të vërtetë.
  const { html } = source;
  const [adresa, setAdresa] = useState<string>();
  useEffect(() => {
    const eRe = URL.createObjectURL(
      new Blob([html.replace("<head>", () => `<head>${URA}`)], { type: "text/html;charset=utf-8" }),
    );
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAdresa(eRe);
    return () => URL.revokeObjectURL(eRe);
  }, [html]);

  const { backgroundColor } = StyleSheet.flatten(style) ?? {};
  return (
    <iframe
      ref={korniza}
      title="Studio Burimi"
      src={adresa}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        border: 0,
        backgroundColor: backgroundColor as string | undefined,
      }}
    />
  );
}
