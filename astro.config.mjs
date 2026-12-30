import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://www.0xichigo.xyz",
  output: "static",
  redirects: {
    "/about": "/",
    "/code": "/work/",
  },
  devToolbar: { enabled: false },
});
