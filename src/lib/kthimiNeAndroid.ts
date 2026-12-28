import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { BackHandler } from "react-native";

// Butoni "prapa" i Android-it bën të njëjtën gjë si shigjeta në ekran. Pa këtë, aty ku s'ka faqe më
// para në radhë (regjistrimi, hyrja e stafit, prezantimi) telefoni del krejt nga aplikacioni.
export function useKthimiNeAndroid(kthehu: (() => void) | undefined) {
  useFocusEffect(
    useCallback(() => {
      if (!kthehu) return;
      const degjuesi = BackHandler.addEventListener("hardwareBackPress", () => {
        kthehu();
        return true;
      });
      return () => degjuesi.remove();
    }, [kthehu]),
  );
}
