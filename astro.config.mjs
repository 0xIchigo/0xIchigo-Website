import { defineConfig } from "astro/config";
import { satteri } from "@astrojs/markdown-satteri";

const site = "https://www.0xichigo.xyz";

// Apply this at build time so it also works before scripts run and on direct visits.
const articleLinks = {
  name: "article-links",
  element: {
    filter: ["a", "img"],
    visit(node, ctx) {
      if (node.tagName === "img") {
        const src = node.properties.src;
        if (/^\.\.\/assets\/[\w.-]+\.(jpg|png|webp)$/.test(src)) {
          ctx.setProperty(node, "data-full", src.replace("../assets/", "/media/"));
        }
        return;
      }
      const url = new URL(node.properties.href, site);
      if (url.origin !== site && ["http:", "https:"].includes(url.protocol)) {
        ctx.setProperty(node, "target", "_blank");
        ctx.setProperty(node, "rel", "noopener noreferrer");
      }
    },
  },
};

export default defineConfig({
  site,
  markdown: { processor: satteri({ hastPlugins: [articleLinks] }) },
  output: "static",
  redirects: {
    "/about": "/",
    "/code": "/work/",
  },
  devToolbar: { enabled: false },
});
