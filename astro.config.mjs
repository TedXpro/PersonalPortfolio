import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://yohannes-woldeyes.vercel.app",
  trailingSlash: "ignore",
  devToolbar: { enabled: false },
  // Code in the text is colored by the site's own styles.
  markdown: { syntaxHighlight: false },
  // Keeps the space between a word and a link, or between two links, as written.
  compressHTML: true,
  vite: {
    // Without this, the Qulf worker fails the first time the dev server loads it.
    optimizeDeps: { exclude: ["qulf"] },
    // Older versions of Safari need prefixes for the frosted glass and the gold lettering.
    build: { cssTarget: ["chrome111", "edge111", "firefox114", "safari16.4", "ios16.4"] },
  },
});
