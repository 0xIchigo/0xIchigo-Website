const viewer = document.querySelector<HTMLDialogElement>("#image-viewer")!;
const stage = viewer.querySelector<HTMLElement>(".stage")!;
const picture = viewer.querySelector("img")!;
const caption = viewer.querySelector<HTMLElement>(".caption")!;
const count = viewer.querySelector<HTMLElement>("[data-count]")!;
const previous = viewer.querySelector<HTMLButtonElement>("[data-prev]")!;
const next = viewer.querySelector<HTMLButtonElement>("[data-next]")!;
const zoom = viewer.querySelector<HTMLButtonElement>("[data-zoom]")!;
let images: HTMLImageElement[] = [];
let index = 0;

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

function show(position: number) {
  index = (position + images.length) % images.length;
  const image = images[index]!;
  fit();
  previous.hidden = next.hidden = images.length < 2;
  count.textContent = images.length > 1 ? (index + 1) + " / " + images.length : "Cover image";
  const title = image.closest("article")!.getAttribute("aria-label");
  caption.textContent = image.alt || title;
  const width = image.naturalWidth || Number(image.getAttribute("width"));
  const height = image.naturalHeight || Number(image.getAttribute("height"));
  picture.style.setProperty("--ratio", String(width && height ? width / height : 1));
  picture.alt = image.alt || title + " cover";
  picture.src = location.protocol !== "file:" && image.dataset.full
    ? image.dataset.full : image.currentSrc || image.src;
}

// Keep the optimized inline image available if an original cannot be fetched.
picture.addEventListener("error", () => {
  const fallback = images[index]?.src;
  if (fallback && picture.src !== fallback) picture.src = fallback;
});

function fit() {
  viewer.classList.remove("zoomed");
  stage.scrollTo(0, 0);
  zoom.title = "Zoom in";
  zoom.setAttribute("aria-label", zoom.title);
}

function toggleZoom(event?: MouseEvent) {
  if (viewer.classList.contains("zoomed")) return fit();
  const rect = picture.getBoundingClientRect();
  if (!rect.width) return;
  const x = event?.detail ? (event.clientX - rect.left) / rect.width : 0.5;
  const y = event?.detail ? (event.clientY - rect.top) / rect.height : 0.5;
  viewer.style.setProperty("--zoom-width", Math.max(rect.width * 2, picture.naturalWidth) + "px");
  viewer.classList.add("zoomed");
  stage.scrollTo(x * picture.offsetWidth - stage.clientWidth / 2, y * picture.offsetHeight - stage.clientHeight / 2);
  zoom.title = "Zoom out";
  zoom.setAttribute("aria-label", zoom.title);
}

previous.onclick = () => show(index - 1);
next.onclick = () => show(index + 1);
zoom.onclick = () => toggleZoom();
// Touch devices use native scrolling. A mouse can drag the zoomed image.
let dragged = false;
picture.addEventListener("pointerdown", event => {
  dragged = false;
  if (event.pointerType !== "mouse" || event.button !== 0 || !viewer.classList.contains("zoomed")) return;
  const { clientX, clientY, pointerId } = event;
  const { scrollLeft, scrollTop } = stage;
  picture.setPointerCapture(pointerId);
  function pan(move: PointerEvent) {
    const x = clientX - move.clientX;
    const y = clientY - move.clientY;
    if (!dragged && Math.hypot(x, y) < 4) return;
    dragged = true;
    stage.scrollTo(scrollLeft + x, scrollTop + y);
  }
  picture.addEventListener("pointermove", pan);
  picture.addEventListener("lostpointercapture", () => picture.removeEventListener("pointermove", pan), { once: true });
});
picture.onclick = event => { if (!dragged) toggleZoom(event); };
// Keep focus and the image in the dialog until the fade finishes. With reduced
// motion there are no transitions to wait for.
async function closeViewer() {
  if (!viewer.open || viewer.classList.contains("closing")) return;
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
  images = [];
  picture.removeAttribute("src");
});
window.addEventListener("resize", () => { if (viewer.open) fit(); });
window.addEventListener("popstate", closeViewer);
