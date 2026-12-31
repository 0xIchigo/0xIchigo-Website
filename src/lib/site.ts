import type { MarkdownInstance } from "astro";
import { profile } from "./profile";

export const absolute = (path: string) => new URL(path, import.meta.env.SITE).href;
export const siteName = `${profile.name} (${profile.handle})`;
const sources = import.meta.glob<MarkdownInstance<{
  title: string; date: string; description: string; updated?: string;
}>>("../posts/*.md", { eager: true });

// Expose only public avatar and article images under stable URLs for social cards and Markdown.
export const media = [...new Set([
  "remi.jpg",
  ...Object.values(sources).flatMap(source =>
    [...source.rawContent().matchAll(/!\[[^\]]*\]\(\.\.\/assets\/([\w.-]+\.(?:jpg|png|webp))\)/g)]
      .map(match => match[1]!)),
])];

export function imageUrl(path: string) {
  const filename = path.split("/").pop()!;
  if (!media.includes(filename)) throw new Error(`Missing public image: ${path}`);
  return absolute("/media/" + filename);
}

// Estimate from the prose at build time. Count link labels, excluding URLs and image descriptions.
function estimateMinutes(markdown: string) {
  const words = markdown
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu);
  return Math.max(1, Math.ceil((words?.length ?? 0) / 220));
}

export const posts = Object.entries(sources).map(([filename, source]) => {
  const slug = filename.split("/").pop()!.replace(/\.md$/, "");
  const { title, description, date, updated } = source.frontmatter;
  if (!/^[a-z0-9-]+$/.test(slug) || !title || !description || !Number.isFinite(Date.parse(date))) {
    throw new Error(`Check the slug, title, description and publication date of ${filename}`);
  }
  const content = source.rawContent().trim();
  const cover = content.match(/^!\[[^\]]*\]\((\.\.\/assets\/[^)]+)\)/m)?.[1];
  return {
    slug, title, description, date, updated, content, Content: source.Content,
    readingMinutes: estimateMinutes(content),
    path: `/posts/${slug}/`, markdown: `/posts/${slug}.md`,
    image: imageUrl(cover ?? "../assets/remi.jpg"),
  };
}).sort((a, b) => b.date.localeCompare(a.date));

export type Post = typeof posts[number];
export const tabs = [
  { id: "about", label: "About", path: "/", markdown: "/about.md",
    title: `${siteName} · ${profile.role} at ${profile.employer}`,
    description: `${siteName} is ${profile.role} at ${profile.employer} and a member of ${profile.member}. Explore his Solana projects, talks and essays.` },
  { id: "work", label: "Work", path: "/work/", markdown: "/work.md",
    title: `Projects and talks · ${siteName}`,
    description: "Selected work by Evan Wyatt, including Orb, Watchtower, Helius for Agents, governance proposals and conference talks." },
  { id: "blog", label: "Blog", path: "/blog/", markdown: "/blog.md",
    title: `Blog · ${siteName}`,
    description: "Essays by Evan Wyatt on Solana governance, AI and the ways technology shapes everyday life." },
];

export const pages = [
  ...tabs.map(tab => ({ ...tab, post: undefined })),
  ...posts.map(post => ({
    id: "blog", path: post.path, markdown: post.markdown, post,
    title: `${post.title} · ${siteName}`, description: post.description,
  })),
];
export type Page = typeof pages[number];
