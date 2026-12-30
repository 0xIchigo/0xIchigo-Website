import { absolute } from "../lib/site";
import { resource } from "../lib/resources";
export const GET = () => resource(`User-agent: *
Allow: /

Sitemap: ${absolute("/sitemap.xml")}
`, "text/plain");
