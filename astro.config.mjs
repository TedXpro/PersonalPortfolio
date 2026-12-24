import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://yohannes-woldeyes.vercel.app",
  trailingSlash: "ignore",
  devToolbar: { enabled: false },
  // Without this, the Qulf worker fails the first time the dev server loads it.
  vite: { optimizeDeps: { exclude: ["qulf"] } },
});
