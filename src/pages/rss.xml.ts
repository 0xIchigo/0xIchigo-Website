import { absolute, posts, siteName, tabs } from "../lib/site";
import { resource, xml } from "../lib/resources";
export const GET = () => resource(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(siteName)} · Blog</title>
    <link>${absolute("/blog/")}</link>
    <description>${xml(tabs.find(tab => tab.id === "blog")!.description)}</description>
    <language>en</language>
    <atom:link href="${absolute("/rss.xml")}" rel="self" type="application/rss+xml" />
${posts.map(post => `    <item>
      <title>${xml(post.title)}</title>
      <link>${xml(absolute(post.path))}</link>
      <guid isPermaLink="true">${xml(absolute(post.path))}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <description>${xml(post.description)}</description>
    </item>`).join("\n")}
  </channel>
</rss>
`, "application/rss+xml");
