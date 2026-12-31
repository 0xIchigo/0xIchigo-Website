function time(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

function setup(root: HTMLElement) {
  const audio = root.querySelector("audio")!;
  const controls = root.querySelector<HTMLElement>("#music-panel")!;
  const expand = root.querySelector<HTMLButtonElement>("[data-expand]")!;
  const label = root.querySelector<HTMLElement>("[data-label]")!;
  const playButtons = root.querySelectorAll<HTMLButtonElement>("[data-play]");
  const previous = root.querySelector<HTMLButtonElement>("[data-prev]")!;
  const next = root.querySelector<HTMLButtonElement>("[data-next]")!;
  const mute = root.querySelector<HTMLButtonElement>("[data-mute]")!;
  const seek = root.querySelector<HTMLInputElement>(".time input")!;
  const volume = root.querySelector<HTMLInputElement>(".controls input")!;
  const elapsed = root.querySelector<HTMLElement>("[data-current]")!;
  const duration = root.querySelector<HTMLElement>("[data-duration]")!;
  const error = root.querySelector<HTMLElement>("[data-error]")!;
  const songs = [...root.querySelectorAll<HTMLButtonElement>("[data-song]")];
  let index = 0;

  function panel(open: boolean) {
    controls.hidden = !open;
    expand.setAttribute("aria-expanded", String(open));
  }
  expand.onclick = () => panel(controls.hidden);
  document.addEventListener("pointerdown", e => {
    if (!controls.hidden && !root.contains(e.target as Node)) panel(false);
  });
  root.addEventListener("focusout", event => {
    if (event.relatedTarget && !root.contains(event.relatedTarget as Node)) panel(false);
  });
  root.addEventListener("keydown", event => {
    if (event.key === "Escape" && !controls.hidden) {
      panel(false);
      expand.focus({ preventScroll: true });
    }
  });

  function updatePlay() {
    const playing = !audio.paused && !audio.error;
    root.classList.toggle("playing", playing);
    label.textContent = playing ? songs[index]!.textContent : "Music";
    for (const button of playButtons) {
      button.title = playing ? "Pause music" : "Play music";
      button.setAttribute("aria-label", button.title);
    }
  }

  function updateTime() {
    seek.disabled = !Number.isFinite(audio.duration) || !audio.duration;
    seek.max = String(seek.disabled ? 1 : audio.duration);
    seek.value = String(audio.currentTime);
    elapsed.textContent = time(audio.currentTime);
    duration.textContent = seek.disabled ? "–:––" : time(audio.duration);
    seek.setAttribute("aria-valuetext", elapsed.textContent + " of " + duration.textContent);
  }

  function select(position: number) {
    index = (position + songs.length) % songs.length;
    const song = songs[index]!;
    for (const button of songs) {
      if (song === button) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
    root.querySelector<HTMLElement>("[data-title]")!.textContent = song.textContent;
    root.querySelector<HTMLElement>("[data-number]")!.textContent = songs.length > 1 ? (index + 1) + "/" + songs.length : "";
    expand.title = "prodichigo — " + song.textContent;
    audio.src = "/music/" + encodeURIComponent(song.dataset.song!) + ".mp3";
    error.textContent = "";
    updateTime();
    updatePlay();
  }

  function fail() {
    error.textContent = "This track couldn’t play. Try again or choose another.";
    updatePlay();
    panel(true);
  }
  async function play() {
    error.textContent = "";
    if (audio.error) audio.load();
    try {
      await audio.play();
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) fail();
    }
  }
  function skip(direction: number) {
    select(index + direction);
    void play();
  }
  for (const button of playButtons) button.onclick = () => audio.paused ? play() : audio.pause();
  previous.onclick = () => skip(-1);
  next.onclick = () => skip(1);
  audio.onended = () => skip(1);
  audio.onplay = audio.onpause = updatePlay;
  audio.onerror = fail;
  audio.ontimeupdate = audio.ondurationchange = updateTime;
  seek.oninput = () => { audio.currentTime = seek.valueAsNumber; updateTime(); };

  function updateVolume() {
    const silent = audio.muted || !audio.volume;
    mute.title = silent ? "Unmute music" : "Mute music";
    mute.setAttribute("aria-label", mute.title);
    root.classList.toggle("muted", silent);
    volume.value = String(audio.muted ? 0 : Math.round(audio.volume * 100));
  }
  audio.onvolumechange = updateVolume;
  volume.oninput = () => {
    audio.volume = volume.valueAsNumber / 100;
    audio.muted = false;
  };
  mute.onclick = () => {
    if (!audio.volume) { audio.volume = 0.35; audio.muted = false; }
    else audio.muted = !audio.muted;
  };
  audio.volume = 0.35;
  // Some mobile browsers only allow the device buttons to adjust volume.
  volume.hidden = audio.volume === 1;
  updateVolume();

  previous.hidden = next.hidden = songs.length < 2;
  songs.forEach((button, position) => {
    button.onclick = () => {
      if (position !== index) select(position);
      void play();
    };
  });
  select(0);
  root.hidden = false;
}

const player = document.querySelector<HTMLElement>("[data-player]");
if (player && location.protocol !== "file:") setup(player);
