const viewer = document.querySelector<HTMLDialogElement>("#image-viewer")!;
const stage = viewer.querySelector<HTMLElement>(".stage")!;
const imageTemplate = viewer.querySelector("img")!;
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const caption = viewer.querySelector<HTMLElement>(".caption")!;
const count = viewer.querySelector<HTMLElement>("[data-count]")!;
const previous = viewer.querySelector<HTMLButtonElement>("[data-prev]")!;
const next = viewer.querySelector<HTMLButtonElement>("[data-next]")!;
const zoom = viewer.querySelector<HTMLButtonElement>("[data-zoom]")!;
let images: HTMLImageElement[] = [];
let picture = imageTemplate;
let zoomAnimation: Animation | undefined;
let index = 0;
let request = 0;

// Readers can be present on first load or fetched later by the tab navigation.
export function prepareImages(article: HTMLElement) {
  if (article.dataset.imagesReady || !viewer.showModal) return;
  article.dataset.imagesReady = "true";
  const pictures = [...article.querySelectorAll<HTMLImageElement>("img")]
    .filter(image => !image.closest("a, button"));
  pictures.forEach((image, position) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "enlarge";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", "Enlarge " + (image.alt || article.getAttribute("aria-label") + " cover"));
    button.title = "Enlarge image";
    image.before(button);
    button.append(image);
    button.addEventListener("click", () => {
      images = pictures;
      show(position);
      viewer.showModal();
    });
  });
}

async function show(position: number) {
  if (viewer.classList.contains("closing")) return;
  const id = ++request;
  index = (position + images.length) % images.length;
  const image = images[index]!;
  const incoming = imageTemplate.cloneNode() as HTMLImageElement;
  const title = image.closest("article")!.getAttribute("aria-label");
  incoming.alt = image.alt || title + " cover";
  const fallback = image.currentSrc || image.src;
  incoming.src = location.protocol !== "file:" && image.dataset.full ? image.dataset.full : fallback;

  // Open immediately, but keep the current slide until its replacement is decoded.
  const switching = viewer.open;
  if (switching) {
    try {
      await incoming.decode();
    } catch {
      if (id !== request) return;
      incoming.src = fallback;
      await incoming.decode().catch(() => {}); // Leave the alt text if both versions fail.
    }
    if (id !== request) return;
  } else {
    incoming.onerror = () => {
      if (incoming.src !== fallback) incoming.src = fallback;
    };
  }

  const width = incoming.naturalWidth || image.naturalWidth || Number(image.getAttribute("width"));
  const height = incoming.naturalHeight || image.naturalHeight || Number(image.getAttribute("height"));
  incoming.style.setProperty("--ratio", String(width && height ? width / height : 1));
  if (switching && motion.matches) crossfade(incoming);
  else stage.replaceChildren(incoming);
  picture = incoming;
  fit();
  previous.hidden = next.hidden = images.length < 2;
  count.textContent = images.length > 1 ? (index + 1) + " / " + images.length : "Cover image";
  caption.textContent = image.alt || title;
}

function crossfade(incoming: HTMLImageElement) {
  const outgoing = picture;
  // Freeze the old image where it was, even when the reader zoomed and panned.
  const rect = outgoing.getBoundingClientRect();
  const frame = stage.getBoundingClientRect();
  const opacity = getComputedStyle(outgoing).opacity;
  outgoing.style.width = rect.width + "px";
  outgoing.style.left = rect.left - frame.left + "px";
  outgoing.style.top = rect.top - frame.top + "px";
  outgoing.setAttribute("aria-hidden", "true");
  stage.append(incoming);
  const timing = { duration: 180, easing: "ease-in-out" };
  // Let interrupted fades finish independently so rapid clicks never clear the frame.
  const fade = outgoing.animate([{ opacity }, { opacity: 0 }], timing);
  fade.onfinish = () => outgoing.remove();
  incoming.animate([{ opacity: 0 }, { opacity: 1 }], timing);
  caption.animate([{ opacity: 0 }, { opacity: 1 }], timing);
}

function fit() {
  zoomAnimation?.cancel();
  zoomAnimation = undefined;
  viewer.classList.remove("zoomed");
  stage.scrollTo(0, 0);
  zoom.title = "Zoom in";
  zoom.setAttribute("aria-label", zoom.title);
}

function toggleZoom(event?: MouseEvent) {
  // Measure before cancelling so a second click reverses from the visible frame.
  const before = picture.getBoundingClientRect();
  if (!before.width || !before.height) return;
  if (viewer.classList.contains("zoomed")) {
    fit();
  } else {
    zoomAnimation?.cancel();
    if (stage.childElementCount > 1) stage.replaceChildren(picture);
    const x = event?.detail ? (event.clientX - before.left) / before.width : 0.5;
    const y = event?.detail ? (event.clientY - before.top) / before.height : 0.5;
    viewer.style.setProperty("--zoom-width", Math.max(picture.offsetWidth * 2, picture.naturalWidth) + "px");
    viewer.classList.add("zoomed");
    stage.scrollTo(x * picture.offsetWidth - stage.clientWidth / 2, y * picture.offsetHeight - stage.clientHeight / 2);
    zoom.title = "Zoom out";
    zoom.setAttribute("aria-label", zoom.title);
  }

  // Set the scrollable layout once, then animate just the image transform.
  if (!motion.matches) return;
  const after = picture.getBoundingClientRect();
  const dx = before.left - after.left;
  const dy = before.top - after.top;
  zoomAnimation = picture.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(${before.width / after.width})` },
    { transform: "none" },
  ], { duration: 240, easing: "cubic-bezier(.22, .75, .25, 1)" });
}

previous.onclick = () => show(index - 1);
next.onclick = () => show(index + 1);
zoom.onclick = () => toggleZoom();
// Touch devices use native scrolling. A mouse can drag the zoomed image.
let dragged = false;
stage.addEventListener("pointerdown", event => {
  if (event.target !== picture) return;
  dragged = false;
  if (event.pointerType !== "mouse" || event.button !== 0 || !viewer.classList.contains("zoomed")) return;
  const { clientX, clientY, pointerId } = event;
  const { scrollLeft, scrollTop } = stage;
  const target = picture;
  target.setPointerCapture(pointerId);
  function pan(move: PointerEvent) {
    const x = clientX - move.clientX;
    const y = clientY - move.clientY;
    if (!dragged && Math.hypot(x, y) < 4) return;
    dragged = true;
    stage.scrollTo(scrollLeft + x, scrollTop + y);
  }
  target.addEventListener("pointermove", pan);
  target.addEventListener("lostpointercapture", () => target.removeEventListener("pointermove", pan), { once: true });
});
stage.onclick = event => { if (event.target === picture && !dragged) toggleZoom(event); };
// Keep focus and the image in the dialog until the fade finishes. With reduced
// motion there are no transitions to wait for.
async function closeViewer() {
  if (!viewer.open || viewer.classList.contains("closing")) return;
  ++request;
  viewer.classList.add("closing");
  await Promise.allSettled(viewer.getAnimations().map(animation => animation.finished));
  viewer.close();
  viewer.classList.remove("closing");
}

viewer.querySelector<HTMLButtonElement>("[data-close]")!.onclick = closeViewer;
viewer.addEventListener("cancel", event => {
  event.preventDefault();
  closeViewer();
});
viewer.addEventListener("click", event => {
  if (event.target !== viewer) return;
  const { left, right, top, bottom } = viewer.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    closeViewer();
  }
});
viewer.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (viewer.classList.contains("zoomed") || images.length < 2) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    show(index + (event.key === "ArrowLeft" ? -1 : 1));
  }
});
viewer.addEventListener("close", () => {
  if (viewer.open) return;
  fit();
  images = [];
  stage.replaceChildren(picture);
  picture.removeAttribute("src");
});
window.addEventListener("resize", () => { if (viewer.open) fit(); });
window.addEventListener("popstate", closeViewer);
