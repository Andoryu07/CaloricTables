import type { CapacitorConfig } from "@capacitor/cli";

const configuration: CapacitorConfig = {
  appId: "io.github.andoryu07.calorictables",
  appName: "Kalorník",
  webDir: "dist",
  plugins: {
    LocalNotifications: { smallIcon: "ic_notification", iconColor: "#2e7d4f" },
  },
};

export default configuration;
