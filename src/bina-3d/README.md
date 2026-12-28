# BINA in 3D

Source of the two 3D scenes in the BINA section.

- `watch.js` is the watch you can take apart (`assets/bina-watch.js`).
- `cloud.js` is the cloud with four rooms (`assets/bina-cloud.js`).
- `parts.js` builds the watch parts and the small shapes both scenes use.

Both share one file with three.js, `assets/bina-3d-*.js`, so a visitor downloads it once. The words for each part and each room are in `index.html` (`.wx-text`).

To rebuild after a change, run this in a copy of the repo (it adds a `node_modules` folder, which does not belong in the site):

```
npm install --no-save three@0.188 esbuild
rm -f assets/bina-3d-*.js
npx esbuild bina-watch=src/bina-3d/watch.js bina-cloud=src/bina-3d/cloud.js --bundle --splitting --minify --format=esm --target=es2021 --legal-comments=none --chunk-names=bina-3d-[hash] --outdir=assets
```
