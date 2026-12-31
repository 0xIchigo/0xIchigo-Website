import { prepareImages } from "./images";

// Every link has a static destination. Enhance navigation without restarting the scene.
const list = document.querySelector<HTMLElement>(".tabs")!;
const card = document.querySelector("main")!;
const blog = document.getElementById("blog")!;
const tabs = [...list.querySelectorAll("a")];
const posts = [...blog.querySelectorAll<HTMLAnchorElement>(".posts a")];
const links = [...tabs, ...posts];
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const offline = location.protocol === "file:";
const blogTab = tabs.find(tab => tab.dataset.panel === "blog")!;
const route = (link: HTMLAnchorElement) => link.getAttribute("href")!;
const fragment = (link: HTMLAnchorElement) => link.dataset.post ? "#post/" + link.dataset.post : "#" + link.dataset.panel;
const readerFor = (link: HTMLAnchorElement) => document.getElementById("post/" + link.dataset.post);
let resize: Animation | undefined;
let selected: HTMLAnchorElement;
let request = 0;

// Keep the metadata for visited routes. Parse new pages in an inert template so
// their canvas, scripts and background assets never run a second time.
const headSelector = 'title, meta[name="description"], meta[property], meta[name^="twitter:"], link[rel="canonical"], link[type="text/markdown"], script[type="application/ld+json"]';
const metadata = (root: ParentNode) => ({
  nodes: [...root.querySelectorAll(headSelector)],
  heading: root.querySelector("header h1"),
});
const heads = new Map([[location.pathname, metadata(document)]]);
const loading = new Map<string, Promise<void>>();
function load(link: HTMLAnchorElement) {
  const path = route(link);
  if (heads.has(path) || offline) return Promise.resolve();
  const pending = loading.get(path);
  if (pending) return pending;
  const task = fetch(path).then(async response => {
    if (!response.ok) throw new Error(path);
    const html = document.createElement("template");
    html.innerHTML = await response.text();
    const reader = html.content.querySelector(".reader");
    if (link.dataset.post && !reader) throw new Error(path);
    if (reader && !readerFor(link)) {
      reader.removeAttribute("data-current");
      blog.append(reader);
    }
    heads.set(path, metadata(html.content));
  }).finally(() => loading.delete(path));
  loading.set(path, task);
  return task;
}

function updateHead(link: HTMLAnchorElement) {
  if (link !== selected) return;
  const meta = heads.get(route(link));
  if (!meta || meta.nodes[0]?.parentElement === document.head) return;
  document.head.querySelectorAll(headSelector).forEach(node => node.remove());
  document.head.append(...meta.nodes);
  card.querySelector("header h1")?.remove();
  if (meta.heading) card.querySelector(".name")!.before(meta.heading);
}

function render(link: HTMLAnchorElement) {
  const previous = selected;
  selected = link;
  const reader = link.dataset.post ? readerFor(link) : null;
  const resizing = previous && motion.matches && Boolean(previous.dataset.post) !== Boolean(reader);
  const from = resizing ? card.getBoundingClientRect().height : 0;
  if (resizing) resize?.cancel();
  for (const tab of tabs) {
    const active = tab === (reader ? blogTab : link);
    tab.tabIndex = active ? 0 : -1;
    tab.setAttribute("aria-selected", String(active));
    tab.removeAttribute("aria-current");
    const panel = document.getElementById(tab.dataset.panel!)!;
    panel.inert = !active;
    panel.hidden = !active;
  }
  blog.querySelector(".reader[data-current]")?.removeAttribute("data-current");
  if (reader) {
    reader.setAttribute("data-current", "");
    const article = reader.querySelector("article")!;
    prepareImages(article);
    article.scrollTop = 0;
    if (previous) reader.querySelector("a")!.focus({ preventScroll: true });
  } else if (previous?.dataset.post && link === blogTab) {
    previous.focus({ preventScroll: true });
  }
  if (resizing) {
    const to = card.getBoundingClientRect().height;
    resize = card.animate(
      [{ minHeight: from + "px" }, { minHeight: to + "px" }],
      { duration: 300, easing: "cubic-bezier(.33, 0, .15, 1)" },
    );
  }
  if (offline) {
    document.title = (link.dataset.post ? link.querySelector("span")! : link).textContent!.trim() + " · Evan Wyatt";
  } else if (heads.has(route(link))) {
    updateHead(link);
  } else {
    // Tab panels are already present. Never delay the fade for a network request.
    load(link).then(() => updateHead(link)).catch(() => {
      if (link === selected) location.assign(route(link));
    });
  }
}

async function navigate(link: HTMLAnchorElement, mode: "push" | "replace" | "restore" = "push") {
  const id = ++request;
  if (link.dataset.post && !readerFor(link)) {
    try { await load(link); }
    catch {
      if (id === request) location.assign(route(link));
      return;
    }
    if (id !== request) return;
  }
  if (mode !== "restore" && link !== selected) {
    const url = offline ? fragment(link) : route(link);
    if (mode === "replace") history.replaceState(null, "", url);
    else history.pushState({ from: selected && route(selected) }, "", url);
  }
  if (link !== selected) render(link);
}

function restore() {
  const legacy = links.find(link => fragment(link) === location.hash);
  if (legacy && !offline) history.replaceState(null, "", route(legacy) + location.search);
  const path = location.pathname.replace(/\/?$/, "/");
  void navigate(legacy ?? links.find(link => route(link) === path) ?? tabs[0]!, "restore");
}

list.setAttribute("role", "tablist");
tabs.forEach((tab, index) => {
  const panel = document.getElementById(tab.dataset.panel!)!;
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", panel.id);
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", tab.id);
  tab.addEventListener("keydown", event => {
    let next;
    switch (event.key) {
      case "ArrowLeft": next = (index + tabs.length - 1) % tabs.length; break;
      case "ArrowRight": next = (index + 1) % tabs.length; break;
      case "Home": next = 0; break;
      case "End": next = tabs.length - 1; break;
      case " ": next = index; break;
      default: return;
    }
    event.preventDefault();
    void navigate(tabs[next]!, "replace");
    tabs[next]!.focus({ preventScroll: true });
  });
});

card.addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = (event.target as Element).closest("a");
  if (!anchor) return;
  const back = anchor.classList.contains("back");
  const link = tabs.find(tab => route(tab) === route(anchor)) ?? anchor;
  if (!links.includes(link)) return;
  event.preventDefault();
  if (selected?.dataset.post && link === blogTab && history.state?.from === route(blogTab)) {
    history.back();
  } else {
    void navigate(link, back ? "replace" : "push");
    if (link !== anchor && !back) link.focus({ preventScroll: true });
  }
});
restore();
window.addEventListener("popstate", restore);
motion.addEventListener("change", () => resize?.cancel());
