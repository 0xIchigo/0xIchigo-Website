import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import config from '../astro.config.mjs';
import { playlist, soundCloud } from '../src/lib/playlist.ts';

const origin = new URL(config.site).origin;
const read = path => readFileSync('dist' + path, 'utf8');
const posts = readdirSync('src/posts').filter(file => file.endsWith('.md')).map(file => file.slice(0,-3));
const urls = ['/', '/work/', '/blog/', ...posts.map(slug => '/posts/' + slug + '/')];
const directory = read('/llms.txt');
const combined = read('/llms-full.txt');
const sitemap = read('/sitemap.xml');
const rss = read('/rss.xml');

test('music only appears for published tracks and never offers a local file picker', () => {
  const published = playlist.filter(({slug}) => statSync('public/music/' + slug + '.mp3', {throwIfNoEntry: false})?.size);
  for (const path of urls) {
    const html = read(path + 'index.html');
    assert.doesNotMatch(html, /<input[^>]*type=["']?file|Choose local MP3s/i);
    assert.ok(html.includes('data-scene'));
    if (!published.length) {
      assert.doesNotMatch(html, /data-player|<audio\b|soundcloud\.com\/prodichigo/);
      continue;
    }
    const audio = html.match(/<audio\b[^>]*>/g);
    assert.equal(audio?.length, 1);
    assert.match(audio[0], /preload="none"/);
    assert.doesNotMatch(audio[0], /autoplay|\bsrc=/);
    const menu = html.match(/<ol class="songs".*?<\/ol>/s)[0];
    assert.deepEqual([...menu.matchAll(/data-song="([^"]+)"/g)].map(m => m[1]), published.map(s => s.slug));
    for (const {slug} of published) {
      assert.ok(menu.includes('href="' + soundCloud + '/' + slug + '"'));
      assert.ok(existsSync('dist/music/' + slug + '.mp3'));
    }
  }
});

test('playlist identifiers are unique, safe filenames', () => {
  assert.equal(new Set(playlist.map(song => song.slug)).size, playlist.length);
  for (const { slug, title } of playlist) {
    assert.match(slug, /^[a-z0-9-]+$/);
    assert.ok(title.trim());
  }
});

test('the writing link opens the blog from the HTML and Markdown bios', () => {
  assert.match(read('/index.html'), /I <a href="\/blog\/"[^>]*>write<\/a> cultural theory/);
  assert.ok(read('/about.md').includes(`I [write](${origin}/blog/) cultural theory`));
});

test('the reading entry follows reading.txt in HTML and Markdown', () => {
  const [title, ...fields] = readFileSync('reading.txt', 'utf8').split(/\r?\n/).map(line => line.trim());
  const url = fields.find(field => /^https?:\/\//i.test(field));
  const author = fields.find(field => field && field !== url);
  const html = read('/index.html');
  const md = read('/about.md');
  assert.equal(html.includes('Currently reading '), Boolean(title));
  assert.equal(md.includes('Currently reading '), Boolean(title));
  if (title) {
    const label = url ? `[${title}](${new URL(url).href})` : title;
    const byline = author ? ` by ${author}` : '';
    assert.equal(md.replace(/\\([\\[\]])/g, '$1').split('\n').find(line => line.startsWith('Currently reading ')),
      `Currently reading *${label}*${byline}`);
    const plainText = value => value.replace(/<[^>]*>/g, '').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
    assert.equal(plainText(html.match(/Currently reading ([\s\S]*?)<\/span>/)[1]), title + byline);
    const citation = html.match(/Currently reading <cite\b[^>]*>(.*?)<\/cite>/)[1];
    assert.equal(citation.startsWith('<a '), Boolean(url));
    assert.equal(plainText(citation), title);
  }
});

test('sitemap, robots and feed enumerate the intended pages', () => {
  assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).sort(), urls.map(path => origin + path).sort());
  assert.ok(read('/robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'));
  assert.equal(rss.match(/<item>/g)?.length, posts.length);
  assert.doesNotMatch(read('/about.md'), /## Motto|Goliath/);
  assert.ok(read('/work.md').includes('[Orb](https://orbmarkets.io/)'));
});

for (const path of urls) {
  test('static metadata and Markdown for ' + path, () => {
    const html = read(path + 'index.html');
    const mdPath = path === '/' ? '/about.md' : path.slice(0, -1) + '.md';
    const markdown = read(mdPath);
    const canonical = origin + path;
    assert.doesNotMatch(html, /Goliath|orbmarkets\.io\/wrapped/);
    assert.ok(html.includes('href="https://orbmarkets.io/"'));
    assert.equal(html.match(/<h1[ >]/g)?.length, 1);
    assert.equal(html.match(/rel="canonical"/g)?.length, 1);
    assert.ok(html.includes('rel="canonical" href="' + canonical + '"'));
    assert.ok(html.includes('property="og:url" content="' + canonical + '"'));
    assert.ok(html.includes('name="twitter:card"'));
    assert.ok(html.includes('href="' + mdPath + '"'));
    assert.ok(directory.includes(origin + mdPath));
    assert.ok(combined.includes(markdown));
    assert.ok(markdown.includes(canonical));
    assert.doesNotMatch(html + markdown, /localhost|127\.0\.0\.1|\/Users\/|\.\.\/assets\//);
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    const graph = data['@graph'];
    const person = graph.find(n => n['@type'] === 'Person');
    assert.ok(person?.name);
    assert.ok(graph.find(n => n.url === canonical && n.description));
    const image = new URL(html.match(/property="og:image" content="([^"]+)"/)[1]);
    assert.equal(image.origin, origin);
    assert.ok(existsSync('dist' + image.pathname));
    for (const [, href] of markdown.matchAll(/\]\((https:\/\/[^)]+)\)/g)) {
      const url = new URL(href);
      if (url.origin === origin) assert.ok(existsSync('dist' + url.pathname), href);
    }
    if (path.startsWith('/posts/')) {
      const article = graph.find(n => n['@type'] === 'BlogPosting');
      assert.equal(article.author['@id'], person['@id']);
      assert.equal(article.url, canonical);
      const minutes = article.timeRequired.match(/^PT([1-9]\d*)M$/)[1];
      const label = minutes + ' min read';
      const listing = read('/blog/index.html').split('href="' + path + '"').at(-1).split('</a>')[0];
      const bar = html.match(/<div class="reader-bar"[^>]*>(.*?)<\/div>/s)[1];
      assert.ok(listing.includes('>' + label + '<'));
      assert.ok(bar.includes('>' + label + '<'));
      assert.ok(markdown.startsWith('# ' + article.headline));
      assert.ok(rss.includes('<link>' + canonical + '</link>'));
      assert.match(html, /<article[^>]*>.*<p>.*<\/article>/s);
      assert.equal(html.match(/<article /g)?.length, 1);
    } else {
      assert.doesNotMatch(html, /<article /);
    }
  });
}

test('outbound links open independently while site navigation stays in the card', () => {
  for (const path of urls) {
    const html = read(path + 'index.html');
    for (const [tag, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>/g)) {
      const url = new URL(href, origin);
      if (url.origin === origin) {
        assert.doesNotMatch(tag, /target="_blank"/);
      } else {
        assert.match(tag, /target="_blank"/);
        assert.match(tag, /rel="noopener noreferrer"/);
      }
    }
  }
});

test('each post image has an optimized preview and an available original', () => {
  for (const slug of posts) {
    const html = read('/posts/' + slug + '/index.html');
    assert.equal(html.match(/<dialog id="image-viewer"/g)?.length, 1);
    const article = html.match(/<article\b[^>]*>(.*?)<\/article>/s)[1];
    for (const [tag] of article.matchAll(/<img\b[^>]*>/g)) {
      const src = tag.match(/\bsrc="([^"]+)"/)[1];
      if (!src.startsWith('/_astro/')) continue;
      const original = tag.match(/data-full="(\/media\/[^"]+)"/)?.[1];
      assert.ok(original && existsSync('dist' + original), tag);
      assert.ok(existsSync('dist' + src), src);
    }
  }
});
