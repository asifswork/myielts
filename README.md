# MyIELTS

React-based IELTS listening practice app with bundled audio assets, normalized question data, a static build pipeline, and a lightweight local preview server.

## What is in this repo

- `src/IELTSListeningLocalTest.jsx`: main IELTS listening experience used by the current app entrypoint
- `src/App.jsx`: earlier spelling/vocabulary prototype kept in the repo as an alternate experiment
- `public/audio/`: local listening audio files used by the test harness
- `public/data/normalized_sections.json`: normalized listening dataset consumed by the UI
- `build.mjs`: static build script using `esbuild`
- `server.mjs`: lightweight preview server for local testing

## Requirements

- Node.js 18+
- npm

## Local development

Install dependencies:

```bash
npm install
```

Run the local preview server:

```bash
npm run dev
```

The app will be available at `http://localhost:4173`.

Optional overrides:

- `PORT`: change the local preview port
- `IELTS_AUDIO_ROOT`: override the audio source directory
- `IELTS_DATASET`: override the dataset file path

## Production build

Build the static site:

```bash
npm run build
```

The output is written to `dist/`.

## Deployment

### quizkid.app subpath deployment

The app has been deployed under:

- `https://quizkid.app/ielts/`

Static files are served from:

- `/var/www/saihaan/html/ielts`

Nginx on the server uses SPA fallback for `/ielts/` so deep links resolve to `/ielts/index.html`.

### Dedicated domain deployment

The same app is also deployed at:

- `https://ieltspractise.com`
- `https://www.ieltspractise.com`

The server uses:

- Nginx
- Let's Encrypt certificate for `ieltspractise.com` and `www.ieltspractise.com`
- dedicated JSON access logging
- dedicated error logging

Current log files on the server:

- `/var/log/nginx/ieltspractise.access.log`
- `/var/log/nginx/ieltspractise.error.log`

Current hardening rules:

- block `PROPFIND`
- block `/graphql`
- block `/v2/api-docs`

## Publish updated build to the server

From the project root:

```bash
npm run build
rsync -av --delete -e 'ssh -i /Users/ommie/Downloads/newkey_1' dist/ root@165.22.68.76:/var/www/saihaan/html/ielts/
```

## Notes

- The repo intentionally tracks source and public assets, not `dist/` or `node_modules/`.
- The preview server serves static output from `dist/` and falls back to `public/` or configured override paths for audio and dataset files.
