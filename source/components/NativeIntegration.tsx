import { App } from "@capacitor/app";
import { SystemBars, SystemBarsStyle } from "@capacitor/core";
import { useColorScheme } from "@mui/material/styles";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { database } from "../database/database";
import { useSettings, useToday } from "../database/hooks";
import { isNative, setVibrationEnabled } from "../native/device";
import { updateReminders } from "../native/reminders";
import { handleBack } from "./backHandler";

const tabs = ["/foods", "/supplements", "/statistics", "/achievements"];
const statusBarColors = { light: "#f5f6f2", dark: "#111512" };

/** Connects the page with the phone: back button, status bar, vibrations and reminders. */
export function NativeIntegration() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { colorScheme } = useColorScheme();
  const settings = useSettings();
  const currentDay = useToday();
  const hasEntryToday = useLiveQuery(
    async () => (await database.entries.where("date").equals(currentDay).count()) > 0,
    [currentDay],
  );
  const goBack = useRef<() => void>(() => undefined);

  useEffect(() => {
    goBack.current = () => {
      if (handleBack()) {
        return;
      }
      if (pathname === "/") {
        void App.minimizeApp();
      } else if (tabs.includes(pathname)) {
        navigate("/", { replace: true });
      } else {
        navigate(-1);
      }
    };
  });

  useEffect(() => {
    if (!isNative) {
      return;
    }
    const listener = App.addListener("backButton", () => goBack.current());
    return () => void listener.then((handle) => handle.remove());
  }, []);

  useEffect(() => {
    const scheme = colorScheme === "dark" ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", statusBarColors[scheme]);
    if (isNative) {
      // SystemBarsStyle.Dark means light icons on a dark background.
      void SystemBars.setStyle({ style: scheme === "dark" ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
    }
  }, [colorScheme]);

  const areVibrationsOn = settings?.preferences.isVibrationEnabled ?? true;
  useEffect(() => setVibrationEnabled(areVibrationsOn), [areVibrationsOn]);

  useEffect(() => {
    if (hasEntryToday !== undefined) {
      void updateReminders();
    }
  }, [hasEntryToday, currentDay]);

  return null;
}
