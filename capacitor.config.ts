import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl =
  process.env.CAPACITOR_SERVER_URL || "https://vertice-seven-hazel.vercel.app";

const config: CapacitorConfig = {
  appId: "com.vertice.app",
  appName: "VÉRTICE",
  webDir: "public",
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http://"),
    androidScheme: "https",
  },
  android: {
    backgroundColor: "#080d0b",
    allowMixedContent: false,
  },
};

export default config;
