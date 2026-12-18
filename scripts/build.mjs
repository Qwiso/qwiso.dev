import { readFile, writeFile, mkdir, copyFile, cp, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.join(root, 'dist');
const origin = 'https://qwiso.dev';
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let nav, footer;

// A still frame of the homepage seascape for the top of every other page: perspective swells and broken moonlight.
function seaBand() {
  const random = value => { const seed = Math.sin(value * 127.1) * 43758.5453; return seed - Math.floor(seed); };
  const paths = [];
  for (let row = 0; row < 18; row++) {
    const depth = row / 17, y = 2 + Math.pow(depth, 1.85) * 112, amplitude = .4 + depth * depth * 4, wavelength = 22 + depth * 90;
    const swell = x => y + Math.sin(x / wavelength + row * .78) * amplitude + Math.sin(x / (wavelength * .43) + row * 1.7) * amplitude * .3;
    let d = '';
    for (let x = 0; x <= 1000; x += 10) d += `${x ? 'L' : 'M'}${x} ${swell(x).toFixed(1)}`;
    paths.push(`<path d="${d}" stroke-opacity="${(.1 + Math.sin(row * 2.4) ** 2 * .16).toFixed(2)}"/>`);
    for (let glint = 0; glint < 4; glint++) {
      const r = random(row * 7 + glint + 1), x = 775 + (r - .5) * (14 + depth * 150) * 2, length = (4 + r * 22) * (.4 + depth);
      paths.push(`<path class="glint" d="M${x.toFixed(1)} ${swell(x).toFixed(1)}h${length.toFixed(1)}" stroke-opacity="${((.12 + random(row * 13 + glint) * .3) * (1 - depth * .65)).toFixed(2)}"/>`);
    }
  }
  return `<div class="sea-band" aria-hidden="true"><svg viewBox="0 0 1000 120" preserveAspectRatio="none" focusable="false">${paths.join('')}</svg></div>`;
}

// Every page except the homepage: About and the 404.
function page({ title, description, url, content }) {
  const absolute = origin + url;
  const navigation = url === '/about/' ? nav.replace('class="about-nav"', 'class="about-nav" aria-current="page"') : nav;
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#121013"><title>${escape(title)} | QwisoDEV</title>
<meta name="description" content="${escape(description)}"><link rel="canonical" href="${absolute}">
<meta property="og:type" content="website"><meta property="og:url" content="${absolute}">
<meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}">
<meta property="og:image" content="${origin}/site-icon.png"><meta property="og:site_name" content="QwisoDEV">
<meta name="twitter:card" content="summary"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="${origin}/site-icon.png">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preload" href="/assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/pages.css">
${url === '/about/' ? '<link rel="stylesheet" href="/about.css">' : ''}
</head><body class="subpage${url === '/about/' ? ' about-page' : ''}"><a class="skip" href="#main">Skip to content</a>${seaBand()}${navigation}<main id="main">${content}</main>${footer}</body></html>`;
}

export async function build() {
  let home = await readFile(path.join(root, 'index.html'), 'utf8');
  // Use the homepage's actual navigation and footer, so markup cannot drift.
  nav = home.match(/<header class="topbar">[\s\S]*?<\/header>/)[0]
    .replace('class="brand" href="#"', 'class="brand" href="/"');
  footer = home.match(/<footer>[\s\S]*?<\/footer>/)[0]
    .replace('class="brand" href="#"', 'class="brand" href="/"')
    .replace('<a href="#home">Back to the surface ↑</a>', '<a href="#top">Back to top ↑</a>');
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const file of ['style.css', 'pages.css', 'about.css', 'app.js', 'repos.json', 'favicon.ico', 'favicon.svg', 'moon.svg', 'site-icon.png']) await copyFile(path.join(root, file), path.join(out, file));
  await cp(path.join(root, 'assets'), path.join(out, 'assets'), { recursive: true });
  await writeFile(path.join(out, 'index.html'), home);
  const experience = JSON.parse(await readFile(path.join(root, 'about.json'), 'utf8'));
  if (!Array.isArray(experience) || experience.some(entry => ['title', 'company', 'location'].some(key => typeof entry[key] !== 'string' || !entry[key].trim()) || typeof entry.description !== 'string')) throw new Error('Each about.json entry needs a title, company, location, and a description string (which may be empty).');
  const resume = `<header class="page-header"><h1>About Qwiso<span class="accent">.</span></h1><a class="text-link" href="https://github.com/Qwiso">github.com/Qwiso <span aria-hidden="true">↗</span></a></header><section class="resume" aria-labelledby="experience-heading"><h2 id="experience-heading">Experience<span class="accent">.</span></h2><div class="resume-entries">${experience.map(entry => `<article class="resume-entry"><h3><span class="job-title">${escape(entry.title)}</span><span class="job-company">, ${escape(entry.company)} <span class="job-location">(${escape(entry.location)})</span></span></h3><p>${escape(entry.description)}</p></article>`).join('')}</div></section>`;
  await mkdir(path.join(out, 'about'), { recursive: true });
  await writeFile(path.join(out, 'about/index.html'), page({ title: 'About', description: 'Professional experience and background — QwisoDEV.', url: '/about/', content: resume }));
  await writeFile(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/about/'].map(url => `<url><loc>${origin}${url}</loc></url>`).join('')}</urlset>`);
  await writeFile(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
  await writeFile(path.join(out, '404.html'), page({ title: 'Page not found', description: 'This page could not be found.', url: '/404.html', content: '<section class="not-found"><h1>Nothing<br><span>here yet.</span></h1><p>This page doesn’t exist, or it has moved.</p><a class="text-link" href="/">← Back home</a></section>' }).replace('<meta name="theme-color"', '<meta name="robots" content="noindex"><meta name="theme-color"'));
  console.log('Built dist/');
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
