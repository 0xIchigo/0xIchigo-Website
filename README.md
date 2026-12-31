# Evan

A static Astro profile, portfolio and blog.

## Update the book

[Edit reading.txt on GitHub](https://github.com/0xIchigo/0xIchigo-Website/edit/main/reading.txt) and replace its contents with one item per line.

1. Book title
2. Author's name, without “by”
3. Full link to the book

The author and link are optional. You can also use just a title, put a link directly below the title, or leave the file empty to hide the bullet. Commit to `main` and Vercel will update the site and Markdown profile automatically.

## Music player

Run `npm run dev`, open Music next to the wind control and choose local MP3s to try a playlist in your browser. These files stay on your device and the selection clears on reload.

To publish a playlist, add MP3s you can publicly distribute to `public/music/`. Every file in that folder will be public. Name each track `01 - Artist - Title.mp3`, `02 - Artist - Title.mp3` and so on. The build sorts tracks by filename and the player displays the title and artist. It stays hidden on the public site when the folder contains no MP3s.

Visitors start playback with Play. The playlist loops and keeps playing as they switch tabs and open posts. The music button expands the seek, volume and track controls.

## Development

Run `npm ci` and `npm run dev` from this folder. Use `npm run build` to write the static site to `dist/` and `npm run preview` to serve the build locally.

- Edit the profile and links in `src/lib/profile.ts`. The panel and its styles live in `src/pages/[...path].astro`. Astro optimizes the original `src/assets/remi.jpg` at build time.
- Add posts to `src/posts/` with `title`, `description`, and a quoted YYYY-MM-DD `date` in the frontmatter. An optional `updated` date uses the same format. The filename determines both URLs. For example, `on-governance.md` generates `/posts/on-governance/` and `/posts/on-governance.md`. The list is sorted newest first.
- The painted ocean and distant clouds are in `public/storm.webp`. The nearer clouds and shafts of light are rendered by `src/scripts/sky.frag`. The waves and reflections in `src/scripts/water.frag` follow the same light changes as the sky and grass.
- Adjust the wind and hillside lighting in `src/scripts/field.frag`, the shape and color of each grass blade in `src/scripts/blade.vert` and the ASCII shading in `src/scripts/type.frag`.

## Publishing

Run `npm run build` and then `node --test tests/*.test.mjs` on Node 24. Publish the contents of `dist/` at the origin configured in `astro.config.mjs` (currently `https://www.0xichigo.xyz`). Keep the apex redirect to www. Configure permanent HTTP redirects for `/about` to `/` and `/code` to `/work/` where supported. Astro also builds HTML redirects for these paths.

Serve Markdown as `text/markdown; charset=utf-8`. The profile, work and article index are available at `/about.md`, `/work.md` and `/blog.md`. The build generates `/llms.txt` with links and `/llms-full.txt` with the combined content. The five current HTML routes have individual canonical URLs, sharing metadata and JSON-LD. The sitemap and RSS feed update on each build.

After launch, check the redirects, article pages, social images, Markdown, `/robots.txt`, `/rss.xml` and `/sitemap.xml` on the public domain. Submit the sitemap in Google Search Console.

## Rendering

The profile and a lightweight still hillside display during startup. On supported browsers, `meadow.ts` transfers the canvas to `scene.worker.ts` so WebGL initialization and drawing run off the UI thread. The on-page fallback loads the same engine on demand. `programs.ts` links the five programs together, polls for completion with `KHR_parallel_shader_compile` when available, and yields between final status checks on older on-page contexts.

The grass and water target 30 frames per second. The engine samples frame timing and occasionally checks whether the GPU finished a previous frame. `quality.ts` uses 1.5-second windows and waits for five healthy windows to try the next higher setting. Unsuccessful retries increase that delay.

| Level | Canvas scale per axis | Cloud scale per axis | Cloud target | Grass density |
| --- | ---: | ---: | ---: | ---: |
| Full | 100% | 100% | 15 fps | 100% |
| Medium | 82% | 72% | 10 fps | 100% |
| Low | 65% | 50% | 7.5 fps | 67% |

Scale is relative to a maximum of three million drawing pixels and 2× pixel density. The profile, artwork, character spacing and animation clock are independent of these settings. Motion stops in hidden tabs and starts paused for reduced motion. Browsers without WebGL 2 or JavaScript show the still hillside in `public/hill.webp`.

Run `node --test tests/quality.test.mjs` on Node 24 to check the adjustment and recovery logic.
