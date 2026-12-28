import { Redirect } from "expo-router";

// Një adresë që s'ekziston (p.sh. nga një lidhje e vjetër) hap fillimin, jo faqen angleze të Expo-s.
export default function FaqjaQeMungon() {
  return <Redirect href="/" />;
}
