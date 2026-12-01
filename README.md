# NEVERA · Smart Tourism Destination OS

Interactive 3D tourism-management dashboard for NEVERA Cairo, with a cinematic video intro, live simulation, 3D digital twin and CCTV surveillance. It is a plain static website (HTML, CSS, JavaScript, images and video) with no build step and no server code.

All figures are simulated demo data generated in the browser.

## What's inside

```
index.html                 entry page
vercel.json                Vercel settings: clean URLs, caching, security headers
css/styles.min.css         all styling, minified (Night = brown palette, Day = limestone)
js/config.js               asset map: every photo and video path (edit to swap media)
js/nevera.min.js           the whole app, minified into one fast-loading file
js/vendor/three.bundle.js  Three.js 3D engine
source/                    readable source of nevera.min.js and the CSS (for editing)
assets/images/             day & night masterplans (AI-upscaled, 3344×1882 WebP), Schneider Electric and AVEVA logos
assets/cameras/            CCTV masterplan + 27 camera photos (AI-upscaled, 1600×900 WebP)
assets/video/              intro video (HD 1920×1110, AI-upscaled) + poster frame
data/                      JSON exports (see below)
```

## Deploy to Vercel

**index.html must be at the top level of what you upload.** If it ends up inside a folder, Vercel shows `404 NOT_FOUND`. Full step-by-step guide: `HOW-TO-DEPLOY.txt`.

**Option 1: Vercel Drop (easiest)**
1. Open https://vercel.com/drop and sign in.
2. Drag the **.zip file itself** onto the page (don't unzip it).
3. Choose a project name and click **Deploy**.

**Option 2: GitHub (auto-deploy on every push)**
1. Unzip, open the folder, select **everything inside it** (Ctrl + A) and upload that to the repository, not the folder itself.
2. In Vercel: **Add New → Project → Import** the repository and click **Deploy**. `vercel.json` already sets Framework = Other, no install or build step, and output = the top folder.
3. If your files are already in a sub-folder on GitHub: Vercel → Settings → Build and Deployment → **Root Directory** → pick that folder → Save → Redeploy.

**Option 3: Vercel CLI**
```bash
npm i -g vercel
cd <unzipped folder with index.html>
vercel --prod
```

## Editing the code

The site runs `js/nevera.min.js` and `css/styles.min.css`. To change something, edit the matching file in `source/`, then rebuild the two minified files (needs Node.js):

```bash
cd source
cat core.js charts.js ui.js motion.js twin.js overview.js modules1.js modules2.js modules3.js cctv.js scenarios.js intro.js app.js > /tmp/nevera.js
npx esbuild /tmp/nevera.js --minify --target=es2020 --outfile=../js/nevera.min.js
npx esbuild styles.css --minify --outfile=../css/styles.min.css
```

## Run locally

Use a local web server rather than double-clicking `index.html`: browsers restrict video and canvas features on `file://` pages.

```bash
npx serve .            # or: python3 -m http.server 8080
```

## Swap photos or the intro video

- Easiest: replace a file in `assets/` with a new one **with the same file name**.
- Or point to a different file in `js/config.js`.
- Camera photos look best at 16:9 (1600×900). The masterplans keep the 1672×941 shape (any size with that ratio works; currently 3344×1882). JPG, PNG or WebP all work.
- Turn the intro off or replay it from **Settings**. Visitors can always press **Skip intro** (Esc) or **Go to Overview** (Enter).

## Data folder

| File | Contents |
|---|---|
| `data/cctv-cameras.json` | 10 security zones and all 135 cameras: ID, zone, location, type, status, IP, resolution, fps, bitrate, photo |
| `data/destination-model.json` | zones, hotels, restaurants, attractions, heritage sites, parking, roads, shuttle fleet, energy and water setup |
| `data/scenarios.json` | the 9 live scenarios with their phases and alert timelines |
| `data/kpi-snapshot-example.json` | example KPI snapshot (visitors, energy, water, revenue, weather, zone loads) |

These are reference exports for integration and reporting. The dashboard itself generates the same model in `js/core.js` and runs the live simulation in the browser.

## Connecting real CCTV streams

In **CCTV Surveillance**, switch to **Live**, open a camera and paste a stream URL (MP4, WebM or MJPEG over HTTP, typically from an RTSP-to-HTTP gateway). Vercel serves the site over HTTPS, so stream URLs must also be **HTTPS**; browsers block `http://` streams on HTTPS pages.

## Notes

- Fonts (Cinzel and Inter) load from Google Fonts; without internet the system fonts are used.
- Total size is about 24 MB: the HD intro video is 10.9 MB and the high-resolution images about 12 MB. Camera photos load only when a camera is opened, and on slower connections the intro shows a short loading indicator so it plays smoothly.
- The overview map and 3D model pause drawing when they are scrolled out of view or the tab is hidden, to keep the dashboard fast.
