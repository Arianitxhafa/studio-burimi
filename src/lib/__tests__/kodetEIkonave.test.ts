import { expect, test } from "@jest/globals";
import libraria from "../../../node_modules/expo-symbols/src/android/symbols.json";
import { kodetEIkonave } from "../../components/kodetEIkonave";

test("kodet e ikonave janë ato të expo-symbols", () => {
  const teLibraria = libraria as Record<string, number>;
  for (const [emri, kodi] of Object.entries(kodetEIkonave)) {
    expect([emri, teLibraria[emri]]).toEqual([emri, kodi]);
  }
});
