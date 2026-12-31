import { profile, work } from "./profile";
import { absolute, imageUrl, pages, posts, siteName, type Page } from "./site";

const link = (label: string, path: string) => `[${label}](${absolute(path)})`;
const list = (items: string[]) => items.map(s => "- " + s).join("\n");
const escapeLabel = (value: string) => value.replace(/([\\[\]])/g, "\\$1");
const bookTitle = escapeLabel(profile.book.title);
const book = profile.book.url ? link(bookTitle, profile.book.url) : bookTitle;
const byline = profile.book.author ? ` by ${escapeLabel(profile.book.author)}` : "";
const bio = `# ${siteName}

${profile.role} at ${link(profile.employer, profile.employerUrl)} and member of ${link(profile.member, profile.memberUrl)}.

I ${link("write", "/blog/")} ${profile.writingTopic}.${book ? `\n\nCurrently reading *${book}*${byline}` : ""}

## Education and credentials

- ${profile.degree}, ${profile.university} (${profile.subjects}).
- ${profile.certification} certified.

## Profiles

${list(Object.entries(profile.socials).map(([name, url]) => link(name, url)))}`;

const projects = `# Selected work by ${profile.name}

${list(work.map(item => {
  const extra = item.speaker ? ` Recorded talk with ${item.speaker}.` : item.note ? " " + item.note : "";
  return `${link(item.title, item.href)} — ${item.detail}.${extra}`;
}))}`;

const index = `# Essays by ${profile.name}

${list(posts.map(p => `${link(p.title, p.markdown)} (${p.date}) — ${p.description} ${link("HTML", p.path)}`))}`;

export function markdown(page: Page) {
  const { post } = page;
  if (!post) {
    const body = page.id === "about" ? bio : page.id === "work" ? projects : index;
    return `${body}

${link("Web page", page.path)} · ${link("Site index", "/llms.txt")}
`;
  }
  const content = post.content.replace(/\]\((\.\.\/assets\/[^)]+)\)/g,
    (_, filename: string) => `](${imageUrl(filename)})`);
  return `# ${post.title}

By ${link(profile.name, "/about.md")} · ${post.date} · ${link("Web page", post.path)}

${content}
`;
}

export const directory = `# ${siteName}

> ${profile.role} at ${profile.employer} and member of ${profile.member}. Personal site, projects, talks and writing.

## Profile

- ${link("About Evan", "/about.md")} — Bio, credentials and official profiles.
- ${link("Selected work", "/work.md")} — Projects, governance, citations and recordings.

## Writing

- ${link("All posts", "/blog.md")}
${list(posts.map(p => `${link(p.title, p.markdown)} (${p.date}) — ${p.description}`))}

## Optional

- ${link("Combined Markdown", "/llms-full.txt")}
- ${link("RSS feed", "/rss.xml")}
- ${link("Sitemap", "/sitemap.xml")}
`;

export function resource(body: string, type: string, path?: string) {
  const headers = new Headers({ "Content-Type": type + "; charset=utf-8" });
  if (path) headers.set("Link", `<${absolute(path)}>; rel="canonical"`);
  return new Response(body, { headers });
}
export function xml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
export const fullText = () => pages.map(markdown).join("\n---\n\n");
