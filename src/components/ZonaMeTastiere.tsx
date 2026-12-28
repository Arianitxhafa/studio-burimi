import { useHeaderHeight } from "expo-router/react-navigation";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, type StyleProp, type ViewStyle } from "react-native";

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  // Lista brenda ka "automaticallyAdjustKeyboardInsets", prandaj në iPhone kjo zonë nuk bën asgjë.
  vetemAndroid?: boolean;
  // Brenda një <Modal>, që e mbulon gjithë ekranin bashkë me kokën.
  neModal?: boolean;
};

// Mban fushat mbi tastierë. Në Android dritarja nuk zvogëlohet më vetë (edge-to-edge), prandaj pa
// "behavior" fusha ku po shkruhet mbetet nën tastierë.
export default function ZonaMeTastiere({ children, style, vetemAndroid = false, neModal = false }: Props) {
  const lartesiaEKokes = useHeaderHeight();
  const android = Platform.OS === "android";
  return (
    <KeyboardAvoidingView
      style={[styles.zona, style]}
      behavior="padding"
      enabled={android || !vetemAndroid}
      keyboardVerticalOffset={android && !neModal ? lartesiaEKokes : 0}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ zona: { flex: 1 } });
