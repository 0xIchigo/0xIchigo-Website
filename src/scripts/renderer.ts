import { programs } from "./programs";
import { frameMs, levels } from "./quality";

export type Surface = HTMLCanvasElement | OffscreenCanvas;
export interface View { width: number; height: number; dpr: number; crop: number; left: number; horizon: number }
type Detail = typeof levels[number];

// Rasterize type once, independently of the number of characters on screen.
function alphabet() {
  const rows = [".'.,:-", "!|i\\;=", "li\\\\r+", "tftfx*", "H#%##x"];
  const atlas = typeof document === "undefined" ? new OffscreenCanvas(144,180) : document.createElement("canvas");
  atlas.width = 6 * 24;
  atlas.height = 5 * 36;
  const ctx = atlas.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 36px Menlo, monospace";
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      ctx.setTransform(1, 0, -.1 + x*.125, 1, 24*x + 12, 36*y + 18);
      ctx.fillText(letter, 0, 0);
    });
  });
  return atlas;
}

export async function renderer(canvas: Surface, gl: WebGL2RenderingContext, signal: AbortSignal) {
  const { field, sky, overlay, water, type } = await programs(gl, signal);
  signal.throwIfAborted();

  function texture(unit: number, repeat = false) {
    const tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const mode = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, mode);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, mode);
    return tex;
  }

  gl.useProgram(field.program);
  const time = field.uniform("time");
  const opening = field.uniform("opening");
  const cells = field.uniform("grid");
  gl.uniform1i(field.uniform("randomMap"), 0);
  texture(0, true);
  let seed = 137;
  const noise = Uint8Array.from({ length: 256*256 }, () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed >>> 24;
  });
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, noise);

  // The cloud layer is slow and soft. Render it at a lower resolution
  // and cadence, then place the cached result behind the grass.
  gl.useProgram(sky.program);
  const skyLight = sky.uniform("light");
  const skyTime = sky.uniform("time");
  const skySize = sky.uniform("size");
  const crop = sky.uniform("crop");
  gl.uniform1i(sky.uniform("volume"), 3);
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 32,32,32, 0, gl.RED, gl.UNSIGNED_BYTE, noise.subarray(0,32768));

  const clouds = texture(4);
  const skyBuffer = gl.createFramebuffer();
  gl.useProgram(overlay.program);
  gl.uniform1i(overlay.uniform("clouds"), 4);
  const extent = overlay.uniform("extent");
  let sw = 0, sh = 0, skyBottom = 0, lastSky = -1;

  gl.useProgram(water.program);
  const seaExtent = water.uniform("extent");
  const seaCrop = water.uniform("crop");
  const seaTime = water.uniform("time");
  const seaLight = water.uniform("opening");
  gl.uniform1i(water.uniform("randomMap"), 0);
  let seaBottom = 0;

  gl.useProgram(type.program);
  const grid = type.uniform("grid");
  const aspect = type.uniform("aspect");
  const count = type.uniform("count");
  const ground = type.uniform("ground");
  const breeze = type.uniform("time");
  gl.uniform1i(type.uniform("letters"), 1);
  gl.uniform1i(type.uniform("meadow"), 2);
  texture(1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, alphabet());
  const buffer = gl.createFramebuffer();
  const meadow = texture(2);
  const cols = 256, rows = 96;
  const sparse = type.uniform("sparse");
  let blades = 0, skyInterval = 0;
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, meadow, 0);
  gl.useProgram(field.program);
  gl.uniform2f(cells, cols, rows);

  function resize(view: View, detail: Detail) {
    const { width: w, height: h, dpr } = view;
    const base = Math.min(dpr, 2, Math.sqrt(3_000_000 / (w*h)));
    const ratio = base * detail.scale;
    const pitch = w < 600 ? 3.7 : 4.5;
    const width = Math.max(1, Math.round(w * ratio));
    const height = Math.max(1, Math.round(h * ratio));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    sw = Math.max(1, Math.round(Math.min(720, w*.58)*detail.skyScale));
    sh = Math.max(1, Math.round(Math.min(340, h*.29)*detail.skyScale));
    skyInterval = detail.skyEvery * frameMs / 1000;
    lastSky = -1;
    skyBottom = Math.round(canvas.height*(1-view.horizon));
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, clouds);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, skyBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, clouds, 0);
    gl.useProgram(sky.program);
    gl.uniform2f(skySize, sw, sh);
    gl.uniform2f(crop, view.crop, view.left);
    gl.useProgram(overlay.program);
    gl.uniform3f(extent, canvas.width, skyBottom, canvas.height-skyBottom);
    // Both layers use the painted horizon and the same crop, including on phones.
    seaBottom = Math.floor(canvas.height*.18);
    gl.useProgram(water.program);
    gl.uniform3f(seaExtent, canvas.width, skyBottom, canvas.height);
    gl.uniform2f(seaCrop, view.crop, view.left);
    const total = Math.ceil(Math.min(31500, 14200 * w/h));
    blades = detail.sparse ? Math.floor(total*2/3) : total;
    gl.useProgram(type.program);
    gl.uniform2f(grid, pitch*ratio, pitch*1.46*ratio);
    gl.uniform1f(aspect, w/h);
    gl.uniform1f(count, total);
    gl.uniform1i(sparse, Number(detail.sparse));
  }

  function draw(seconds: number) {
    // Time the opening to the passing edge of the same cloud volume.
    // Interpolate the first octave at the shaft origin without a GPU readback.
    const x = .83 + seconds*.091 - .5;
    const z = seconds*.019 + 1.5;
    const ix = Math.floor(x), iz = Math.floor(z);
    function row(k: number) {
      const offset = (k & 31) * 1024;
      const a = noise[offset + (ix & 31)]!;
      return a + (noise[offset + ((ix+1) & 31)]! - a) * (x-ix);
    }
    const coverage = (row(iz)*(1-z+iz) + row(iz+1)*(z-iz))/255;
    const light = Math.min(1,Math.max(0, 1.10 - coverage*1.23 + .13*Math.sin(seconds*.72)));
    if (seconds - lastSky >= skyInterval - .002) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, skyBuffer);
      gl.viewport(0, 0, sw, sh);
      gl.useProgram(sky.program);
      gl.uniform1f(skyTime, seconds);
      gl.uniform1f(skyLight, light);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      lastSky = seconds;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.viewport(0, 0, cols, rows);
    gl.useProgram(field.program);
    gl.uniform1f(time, seconds);
    gl.uniform1f(opening, light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.viewport(0, skyBottom, canvas.width, canvas.height-skyBottom);
    gl.useProgram(overlay.program);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.viewport(0, seaBottom, canvas.width, skyBottom-seaBottom);
    gl.useProgram(water.program);
    gl.uniform1f(seaTime, seconds);
    gl.uniform1f(seaLight, light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.viewport(0, 0, canvas.width, Math.round(canvas.height*.65));
    // Draw near blades first so their pixels can skip the hidden layers.
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(type.program);
    gl.uniform1f(breeze, seconds);
    gl.uniform1i(ground, 0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 12, blades);
    gl.uniform1i(ground, 1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 514, 12);
    gl.disable(gl.DEPTH_TEST);
  }
  return { draw, resize };
}
