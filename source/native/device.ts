import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

export const isNative = Capacitor.isNativePlatform();

let isVibrationEnabled = true;

export function setVibrationEnabled(enabled: boolean) {
  isVibrationEnabled = enabled;
}

export function vibrate(kind: "light" | "medium" | "success" = "light") {
  if (!isVibrationEnabled) {
    return;
  }
  const done =
    kind === "success"
      ? Haptics.notification({ type: NotificationType.Success })
      : Haptics.impact({ style: kind === "medium" ? ImpactStyle.Medium : ImpactStyle.Light });
  done.catch(() => undefined);
}
