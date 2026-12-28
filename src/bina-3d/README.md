# BINA in 3D

Source of the three 3D scenes in the BINA section.

- `hero.js` is the table at the top: two phones, the watch and the app icon, in both directions (`assets/bina-hero.js`).
- `ui.js` draws what the phones and the watch show. The people on the screens are clips: `films/bina-avatar.mp4` (colour on top, its cut-out below) and `films/bina-signer.mp4`.
- `watch.js` is the watch you can take apart (`assets/bina-watch.js`).
- `cloud.js` is the cloud with four rooms (`assets/bina-cloud.js`).
- `parts.js` builds the watch parts and the small shapes the scenes share. `logo.json` is the outline of the logo.

All three share one file with three.js, `assets/bina-3d-*.js`, so a visitor downloads it once. The words for the steps, the parts and the rooms are in `index.html` (`.bh-steps`, `.wx-text`). If a browser has no 3D, it shows `assets/bina-hero*.webp` and the words still work.

To rebuild after a change, run this in a copy of the repo (it adds a `node_modules` folder, which does not belong in the site):

```
npm install --no-save three@0.188 esbuild
rm -f assets/bina-3d-*.js
npx esbuild bina-hero=src/bina-3d/hero.js bina-watch=src/bina-3d/watch.js bina-cloud=src/bina-3d/cloud.js --bundle --splitting --minify --format=esm --target=es2021 --legal-comments=none --chunk-names=bina-3d-[hash] --outdir=assets
```
