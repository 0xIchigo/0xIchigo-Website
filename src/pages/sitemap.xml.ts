import { absolute, pages } from "../lib/site";
import { resource, xml } from "../lib/resources";
export const GET = () => resource(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(page => {
  const updated = page.post?.updated;
  return `  <url><loc>${xml(absolute(page.path))}</loc>${updated ? `<lastmod>${xml(updated)}</lastmod>` : ""}</url>`;
}).join("\n")}
</urlset>
`, "application/xml");
